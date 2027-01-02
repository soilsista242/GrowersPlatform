# No-container stack: Lambda (Function URL) + S3 (OAC) + CloudFront + ACM + Route 53.
# This file is applied alongside main.tf (VPC/RDS/S3 uploads/Secrets/Route 53 zone).
# Existing resources (soilsista-web-pilot, soilsista-lambda-artifacts-pilot,
# soilsista-backend, soilsista.org zone) are referenced by name; import them if
# applying to an account where Terraform has never managed them.

variable "backend_function_url" {
  description = "Public URL of the soilsista-backend Lambda Function URL"
  type        = string
}

variable "backend_function_arn" {
  description = "ARN of the soilsista-backend Lambda function"
  type        = string
}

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

variable "acm_certificate_arn" {
  description = "Existing ACM certificate ARN (us-east-1) for the domains; leave empty to request one"
  type        = string
  default     = ""
}

locals {
  acm_certificate_arn = var.acm_certificate_arn != "" ? var.acm_certificate_arn : aws_acm_certificate.this[0].arn
}

resource "aws_s3_bucket_public_access_block" "web" {
  bucket                  = var.web_bucket_name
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

data "aws_s3_bucket" "web" {
  bucket = var.web_bucket_name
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
  bucket = var.web_bucket_name
  policy = data.aws_iam_policy_document.web_oac.json
}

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
    domain_name              = data.aws_s3_bucket.web.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.web.id
  }

  origin {
    origin_id   = "lambda-api"
    domain_name = replace(var.backend_function_url, "https://", "")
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
    cache_policy_id        = "658327ea-f89d-4fab-a63d-7e88639e58f6" # CachingOptimized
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
    cache_policy_id          = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad" # CachingDisabled
    origin_request_policy_id = "216adef6-5c7f-47e4-b989-5492eafa07d3" # AllViewerExceptHostHeader
    compress                 = true
  }

  viewer_certificate {
    acm_certificate_arn      = local.acm_certificate_arn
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
  count                     = var.acm_certificate_arn == "" ? 1 : 0
  domain_name               = var.domain_name
  subject_alternative_names = [var.api_domain]
  validation_method         = "DNS"
  lifecycle { create_before_destroy = true }
}

resource "aws_route53_record" "acm_validation" {
  for_each = {
    for dvo in aws_acm_certificate.this[0].domain_validation_options : dvo.domain_name => {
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
  count                   = var.acm_certificate_arn == "" ? 1 : 0
  certificate_arn         = aws_acm_certificate.this[0].arn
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

# CloudFront requires certificates in us-east-1.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
}