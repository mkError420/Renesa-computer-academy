output "service_url" {
  description = "Public HTTPS URL of the deployed web application."
  value       = google_cloud_run_v2_service.web.uri
}

output "mysql_connection_name" {
  description = "Cloud SQL MySQL instance connection identifier."
  value       = google_sql_database_instance.alden_mysql.connection_name
}

output "backup_bucket_name" {
  description = "Encrypted bucket storing automated off-site backups."
  value       = google_storage_bucket.backups.name
}
