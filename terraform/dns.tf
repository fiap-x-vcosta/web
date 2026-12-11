resource "google_dns_record_set" "www" {
  name         = "${local.www_hostname}."
  managed_zone = local.dns_zone_name
  type         = "A"
  ttl          = 300
  rrdatas      = [google_compute_global_address.web.address]
}

resource "google_dns_record_set" "apex" {
  name         = "${local.apex_hostname}."
  managed_zone = local.dns_zone_name
  type         = "A"
  ttl          = 300
  rrdatas      = [google_compute_global_address.web.address]
}
