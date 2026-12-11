locals {
  dns_zone_name = data.terraform_remote_state.bootstrap.outputs.dns_managed_zone_name
  dns_name      = trimsuffix(data.terraform_remote_state.bootstrap.outputs.dns_name, ".")
  www_hostname  = "www.${local.dns_name}"
  apex_hostname = local.dns_name
}
