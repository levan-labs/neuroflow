terraform {
  required_version = ">= 1.17.0"

  required_providers {
    # Local provider used for zero-cost architecture specification and testing
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5.0"
    }
  }
}

# 1. Environment Variable
variable "environment" {
  description = "Target deployment environment"
  type        = string
  default     = "production"
}

# 2. Resource: Generate Infrastructure Specification Manifest
resource "local_file" "infra_manifest" {
  filename = "${path.module}/neuroflow-infra-spec.json"
  content = jsonencode({
    project     = "NeuroFlow"
    environment = var.environment
    managed_by  = "Terraform"
    cloud_ready = true
    specs = {
      frontend_service = "Nginx-Unprivileged-Alpine"
      backend_service  = "FastAPI-Python3.12"
      ai_engine        = "Gemini-Flash"
      orchestrator     = "Kubernetes (k3d)"
    }
  })
}

# 3. Output
output "spec_file_path" {
  description = "The path of the generated infrastructure spec"
  value       = local_file.infra_manifest.filename
}
