output "bucket_name" {
  description = "Bucket GCS do front estático."
  value       = google_storage_bucket.static.name
}

output "lb_ip" {
  description = "IP global do HTTPS LB."
  value       = google_compute_global_address.web.address
}

output "www_hostname" {
  description = "Host canônico do front."
  value       = local.www_hostname
}

output "apex_hostname" {
  description = "Apex (redirect 301 → www)."
  value       = local.apex_hostname
}

output "url_map_https_name" {
  description = "Nome do URL map HTTPS (invalidação CDN)."
  value       = google_compute_url_map.https.name
}

output "ssl_certificate_name" {
  description = "Certificado gerenciado www + apex."
  value       = google_compute_managed_ssl_certificate.web.name
}
