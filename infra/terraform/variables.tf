variable "project_id" {
  description = "Target cloud project identifier."
  type        = string
}

variable "region" {
  description = "Primary deployment region."
  type        = string
  default     = "us-central1"
}

variable "app_name" {
  description = "Short application prefix for provisioned resources."
  type        = string
  default     = "alden-advisory"
}

variable "environment" {
  description = "Deployment environment (staging or production)."
  type        = string
  default     = "production"

  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "Environment must be either 'staging' or 'production'."
  }
}

variable "db_tier" {
  description = "Managed MySQL instance machine tier."
  type        = string
  default     = "db-custom-2-4096"
}

variable "container_image" {
  description = "Container image URI built by the CI/CD pipeline."
  type        = string
}

variable "admin_passcode_secret_name" {
  description = "Secret Manager name storing the administrator passcode."
  type        = string
  default     = "alden-admin-passcode"
}
