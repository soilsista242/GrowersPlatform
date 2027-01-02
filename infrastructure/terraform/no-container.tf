# No-container stack: Lambda (Function URL) + S3 (OAC) + CloudFront + ACM + Route 53.
# Applied alongside main.tf (VPC/RDS/S3 uploads/Secrets/Route 53 zone).
# Terraform manages the backend/migration Lambdas, the Function URL, CloudFront,
# the certificate, and the DNS records. Existing resources are imported below.

variable "web_bucket_name" {
  description = "S3 bucket hosting the static export"
  type        = string
  default     = "soilsista-web-pilot"
}

variable "artifact_bucket_name" {
  description = "S3 bucket hosting Lambda deployment artifacts"
  type        = string
  default     = "soilsista-lambda-artifacts-pilot"
}

variable "backend_artifact_key" {
  description = "S3 key for the backend Lambda zip"
  type        = string
  default     = "lambda/lambda.zip"
}

variable "migration_artifact_key" {
  description = "S3 key for the migration Lambda zip"
  type        = string
  default     = "migration/migration.zip"
}

variable "backend_zip" {
  description = "Local backend zip used for source_code_hash (CI uploads the same artifact)"
  type        = string
}

variable "migration_zip" {
  description = "Local migration zip used for source_code_hash (CI uploads the same artifact)"
  type        = string
}

variable "domain_name" {
  description = "Apex domain for CloudFront"
  type        = string
  default     = "soilsista.org"
}

variable "api_domain" {
  description = "API subdomain for CloudFront"
  type        = string
  default     = "api.soilsista.org"
}

data "aws_secretsmanager_secret_version" "db" {
  secret_id = aws_secretsmanager_secret.db.id
}

data "aws_secretsmanager_secret_version" "jwt" {
  secret_id = aws_secretsmanager_secret.jwt.id
}

locals {
  db_url = data.aws_secretsmanager_secret_version.db.secret_string
  jwt    = jsondecode(data.aws_secretsmanager_secret_version.jwt.secret_string)
}

resource "aws_s3_bucket" "web" {
  bucket = var.web_bucket_name
}

resource "aws_s3_bucket" "artifacts" {
  bucket = var.artifact_bucket_name
}

resource "aws_s3_bucket_public_access_block" "web" {
  bucket                  = aws_s3_bucket.web.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_public_access_block" "artifacts" {
  bucket                  = aws_s3_bucket.artifacts.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_cloudfront_origin_access_control" "web" {
  name                              = "${var.domain_name}-web-oac"
  description                       = "OAC for the static site bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_iam_policy_document" "web_oac" {
  statement {
    sid    = "AllowCloudFrontServicePrincipalReadOnly"
    effect = "Allow"
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    actions   = ["s3:GetObject"]
    resources = ["arn:aws:s3:::${var.web_bucket_name}/*"]
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "web" {
  bucket = aws_s3_bucket.web.id
  policy = data.aws_iam_policy_document.web_oac.json
}

# ---------- Lambda ----------
resource "aws_iam_role" "lambda" {
  name = "${var.project}-lambda-tf-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "lambda_basic" {
  role       = aws_iam_role.lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "lambda" {
  name = "${var.project}-lambda-policy"
  role = aws_iam_role.lambda.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
        Resource = "arn:aws:bedrock:${var.aws_region}::foundation-model/${var.bedrock_model_id}*"
      },
      {
        Effect = "Allow"
        Action = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"]
        Resource = [
          aws_s3_bucket.uploads.arn,
          "${aws_s3_bucket.uploads.arn}/*",
          aws_s3_bucket.artifacts.arn,
          "${aws_s3_bucket.artifacts.arn}/*",
        ]
      },
      {
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = [aws_secretsmanager_secret.db.arn, aws_secretsmanager_secret.jwt.arn]
      },
    ]
  })
}

resource "aws_lambda_function" "backend" {
  function_name    = "${var.project}-backend"
  role             = aws_iam_role.lambda.arn
  runtime          = "nodejs20.x"
  handler          = "index.handler"
  architectures    = ["x86_64"]
  timeout          = 60
  memory_size      = 1024
  s3_bucket        = aws_s3_bucket.artifacts.id
  s3_key           = var.backend_artifact_key
  source_code_hash = filebase64sha256(var.backend_zip)

  vpc_config {
    subnet_ids         = aws_subnet.private[*].id
    security_group_ids = [aws_security_group.lambda.id]
  }

  environment {
    variables = {
      DATABASE_URL       = local.db_url
      JWT_ACCESS_SECRET  = local.jwt.JWT_ACCESS_SECRET
      JWT_REFRESH_SECRET = local.jwt.JWT_REFRESH_SECRET
      CORS_ORIGIN        = "${var.domain_name},https://www.${var.domain_name}"
      BEDROCK_MODEL_ID   = var.bedrock_model_id
      S3_BUCKET          = aws_s3_bucket.uploads.id
      LOG_LEVEL          = "info"
    }
  }

  depends_on = [aws_iam_role_policy.lambda]
}

resource "aws_lambda_function" "migration" {
  function_name    = "${var.project}-migration"
  role             = aws_iam_role.lambda.arn
  runtime          = "nodejs20.x"
  handler          = "migrate.handler"
  architectures    = ["x86_64"]
  timeout          = 60
  memory_size      = 1024
  s3_bucket        = aws_s3_bucket.artifacts.id
  s3_key           = var.migration_artifact_key
  source_code_hash = filebase64sha256(var.migration_zip)

  vpc_config {
    subnet_ids         = aws_subnet.private[*].id
    security_group_ids = [aws_security_group.lambda.id]
  }

  environment {
    variables = {
      DATABASE_URL = local.db_url
      LOG_LEVEL    = "info"
    }
  }

  depends_on = [aws_iam_role_policy.lambda]
}

resource "aws_lambda_function_url" "backend" {
  function_name      = aws_lambda_function.backend.function_name
  authorization_type = "NONE"
  cors {
    allow_origins = ["https://${var.domain_name}", "https://www.${var.domain_name}"]
    allow_methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    allow_headers = ["content-type", "authorization"]
    max_age       = 86400
  }
}

resource "aws_lambda_permission" "function_url" {
  statement_id           = "public-invoke-url"
  action                 = "lambda:InvokeFunctionUrl"
  function_name          = aws_lambda_function.backend.function_name
  principal              = "*"
  function_url_auth_type = "NONE"
}

resource "aws_lambda_permission" "function_url_invoke" {
  statement_id  = "public-invoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.backend.function_name
  principal     = "*"
}

# ---------- CloudFront ----------
resource "aws_cloudfront_function" "spa_rewrite" {
  name    = "${var.domain_name}-spa-rewrite"
  runtime = "cloudfront-js-2.0"
  comment = "Serve index.html for client-side routes"
  code    = <<-EOF
    function handler(event) {
      var request = event.request;
      var uri = request.uri;
      if (uri.startsWith('/api/')) {
        return request;
      }
      if (uri.endsWith('/')) {
        request.uri = uri + 'index.html';
        return request;
      }
      if (uri.indexOf('.') === -1) {
        request.uri = '/index.html';
      }
      return request;
    }
  EOF
}

resource "aws_cloudfront_distribution" "site" {
  provider            = aws.us_east_1
  aliases             = [var.domain_name, var.api_domain]
  default_root_object = "index.html"
  price_class         = "PriceClass_All"
  enabled             = true
  is_ipv6_enabled     = true

  origin {
    origin_id                = "s3-web"
    domain_name              = aws_s3_bucket.web.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.web.id
  }

  origin {
    origin_id   = "lambda-api"
    domain_name = replace(aws_lambda_function_url.backend.function_url, "https://", "")
    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    target_origin_id       = "s3-web"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    cache_policy_id        = "658327ea-f89d-4fab-a63d-7e88639e58f6"
    compress               = true
    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.spa_rewrite.arn
    }
  }

  ordered_cache_behavior {
    path_pattern             = "/api/*"
    target_origin_id         = "lambda-api"
    viewer_protocol_policy   = "redirect-to-https"
    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "PATCH", "POST", "DELETE"]
    cached_methods           = ["GET", "HEAD"]
    cache_policy_id          = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad"
    origin_request_policy_id = "216adef6-5c7f-47e4-b989-5492eafa07d3"
    compress                 = true
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.this.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  custom_error_response {
    error_code         = 403
    response_code      = 200
    response_page_path = "/index.html"
  }

  custom_error_response {
    error_code         = 404
    response_code      = 200
    response_page_path = "/index.html"
  }

  tags = { Project = "soilsista" }
}

resource "aws_acm_certificate" "this" {
  domain_name               = var.domain_name
  subject_alternative_names = [var.api_domain]
  validation_method         = "DNS"
  lifecycle { create_before_destroy = true }
}

resource "aws_route53_record" "acm_validation" {
  for_each = {
    for dvo in aws_acm_certificate.this.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      type   = dvo.resource_record_type
      record = dvo.resource_record_value
    }
  }
  zone_id = aws_route53_zone.main.zone_id
  name    = each.value.name
  type    = each.value.type
  records = [each.value.record]
  ttl     = 60
}

resource "aws_acm_certificate_validation" "this" {
  certificate_arn         = aws_acm_certificate.this.arn
  validation_record_fqdns = [for r in aws_route53_record.acm_validation : r.fqdn]
}

resource "aws_route53_record" "apex" {
  zone_id = aws_route53_zone.main.zone_id
  name    = var.domain_name
  type    = "A"
  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "api" {
  zone_id = aws_route53_zone.main.zone_id
  name    = var.api_domain
  type    = "A"
  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}

# CloudFront requires its certificate in us-east-1.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.site.id
}

output "cloudfront_domain_name" {
  value = aws_cloudfront_distribution.site.domain_name
}

output "backend_function_url" {
  value = aws_lambda_function_url.backend.function_url
}

output "migration_function_name" {
  value = aws_lambda_function.migration.function_name
}

# ---------- Imports for resources created outside Terraform ----------
import {
  to = aws_s3_bucket.web
  id = var.web_bucket_name
}

import {
  to = aws_s3_bucket.artifacts
  id = var.artifact_bucket_name
}

import {
  to = aws_lambda_function.backend
  id = "${var.project}-backend"
}