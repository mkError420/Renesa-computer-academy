terraform {
  required_version = ">= 1.6.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.30"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# Managed MySQL 8.0 database with automated daily backups and point-in-time recovery
resource "google_sql_database_instance" "alden_mysql" {
  name                = "${var.app_name}-mysql-${var.environment}"
  database_version    = "MYSQL_8_0"
  region              = var.region
  deletion_protection = var.environment == "production"

  settings {
    tier              = var.db_tier
    availability_type = var.environment == "production" ? "REGIONAL" : "ZONAL"
    disk_autoresize   = true
    disk_size         = 20

    backup_configuration {
      enabled                        = true
      binary_log_enabled             = true
      start_time                     = "03:00"
      transaction_log_retention_days = 7

      backup_retention_settings {
        retained_backups = 30
        retention_unit   = "COUNT"
      }
    }

    ip_configuration {
      ipv4_enabled = false
      ssl_mode     = "ENCRYPTED_ONLY"
    }
  }
}

resource "google_sql_database" "alden_db" {
  name      = "alden_advisory"
  instance  = google_sql_database_instance.alden_mysql.name
  charset   = "utf8mb4"
  collation = "utf8mb4_unicode_ci"
}

# Encrypted off-site backup archive bucket with 90-day lifecycle retention
resource "google_storage_bucket" "backups" {
  name                        = "${var.project_id}-${var.app_name}-backups-${var.environment}"
  location                    = var.region
  uniform_bucket_level_access = true
  force_destroy               = var.environment != "production"

  versioning {
    enabled = true
  }

  lifecycle_rule {
    condition {
      age = 90
    }
    action {
      type = "Delete"
    }
  }
}

# Cloud Run service hosting the web application and REST API
resource "google_cloud_run_v2_service" "web" {
  name     = "${var.app_name}-${var.environment}"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    scaling {
      min_instance_count = var.environment == "production" ? 1 : 0
      max_instance_count = 10
    }

    containers {
      image = var.container_image

      ports {
        container_port = 3000
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      env {
        name  = "MYSQL_DATABASE"
        value = google_sql_database.alden_db.name
      }

      env {
        name = "ADMIN_PASSCODE"
        value_source {
          secret_key_ref {
            secret  = var.admin_passcode_secret_name
            version = "latest"
          }
        }
      }
    }
  }
}
