# infrastructure/terraform/main.tf
terraform {
  required_version = ">= 1.5"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

variable "aws_region" { default = "us-east-1" }
variable "project" { default = "soilsista" }
variable "environment" { default = "pilot" }
variable "db_name" { default = "soilsista" }
variable "db_username" { default = "soilsista" }
variable "db_password" { default = "changeme-in-secrets" }
variable "frontend_domain" { default = null }

provider "aws" { region = var.aws_region }

# ---------- VPC ----------
resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
  tags       = { Name = "${var.project}-${var.environment}-vpc" }
}

resource "aws_subnet" "public" {
  count                   = 2
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.${count.index}.0/24"
  availability_zone       = data.aws_availability_zones.available.names[count.index]
  map_public_ip_on_launch = true
  tags                    = { Name = "${var.project}-public-${count.index}" }
}

resource "aws_subnet" "private" {
  count             = 2
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.${10 + count.index}.0/24"
  availability_zone = data.aws_availability_zones.available.names[count.index]
  tags              = { Name = "${var.project}-private-${count.index}" }
}

data "aws_availability_zones" "available" { state = "available" }

resource "aws_internet_gateway" "gw" { vpc_id = aws_vpc.main.id }
resource "aws_nat_gateway" "nat" {
  count         = 1
  allocation_id = aws_eip.nat[count.index].id
  subnet_id     = aws_subnet.public[0].id
}
resource "aws_eip" "nat" {
  count  = 1
  domain = "vpc"
}

resource "aws_route_table" "private" {
  count  = 2
  vpc_id = aws_vpc.main.id
  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = aws_nat_gateway.nat[0].id
  }
  tags = { Name = "${var.project}-private-rt-${count.index}" }
}
resource "aws_route_table_association" "private" {
  count          = 2
  subnet_id      = aws_subnet.private[count.index].id
  route_table_id = aws_route_table.private[count.index].id
}

# ---------- Security Groups ----------
resource "aws_security_group" "lambda" {
  vpc_id = aws_vpc.main.id
  name   = "${var.project}-lambda-sg"
  egress = [
    {
      protocol         = "-1"
      from_port        = 0
      to_port          = 0
      cidr_blocks      = ["0.0.0.0/0"]
      ipv6_cidr_blocks = []
      prefix_list_ids  = []
      security_groups  = []
      self             = false
      description      = "Allow all outbound"
    },
  ]
  tags = { Name = "${var.project}-lambda-sg" }
}

resource "aws_security_group" "rds" {
  vpc_id = aws_vpc.main.id
  name   = "${var.project}-rds-sg"
  ingress = [
    {
      protocol         = "tcp"
      from_port        = 5432
      to_port          = 5432
      cidr_blocks      = []
      ipv6_cidr_blocks = []
      prefix_list_ids  = []
      security_groups  = [aws_security_group.lambda.id]
      self             = false
      description      = "PostgreSQL from Lambda"
    },
  ]
  egress = [
    {
      protocol         = "-1"
      from_port        = 0
      to_port          = 0
      cidr_blocks      = ["0.0.0.0/0"]
      ipv6_cidr_blocks = []
      prefix_list_ids  = []
      security_groups  = []
      self             = false
      description      = "Allow all outbound"
    },
  ]
  tags = { Name = "${var.project}-rds-sg" }
}

# ---------- Database ----------
resource "aws_db_subnet_group" "main" {
  name       = "${var.project}-db-subnet-group"
  subnet_ids = aws_subnet.private[*].id
  lifecycle {
    ignore_changes = [subnet_ids]
  }
}

resource "aws_db_instance" "main" {
  identifier             = "${var.project}-${var.environment}-db"
  engine                 = "postgres"
  engine_version         = "18.3"
  instance_class         = "db.t3.micro"
  allocated_storage      = 20
  db_name                = var.db_name
  username               = var.db_username
  password               = var.db_password
  db_subnet_group_name   = aws_db_subnet_group.main.id
  vpc_security_group_ids = [aws_security_group.rds.id]
  skip_final_snapshot    = true
  tags                   = { Name = "${var.project}-db" }
  lifecycle {
    ignore_changes = [vpc_security_group_ids, password]
  }
}

# ---------- S3 ----------
resource "aws_s3_bucket" "uploads" {
  bucket = "${var.project}-uploads-${var.environment}"
  tags   = { Name = "${var.project}-uploads" }
}
resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket              = aws_s3_bucket.uploads.id
  block_public_acls   = true
  block_public_policy = true
}

# ---------- IAM ----------








# ---------- ECS Task Definitions ----------


# ---------- ECS Services ----------


# ---------- Secrets Manager ----------
resource "aws_secretsmanager_secret" "db" {
  name        = "${var.project}/db-url"
  description = "Database connection string"
}
resource "aws_secretsmanager_secret_version" "db" {
  secret_id     = aws_secretsmanager_secret.db.id
  secret_string = "postgresql://${var.db_username}:${var.db_password}@${aws_db_instance.main.endpoint}:5432/${var.db_name}"

  lifecycle {
    ignore_changes = [secret_string]
  }
}

resource "aws_secretsmanager_secret" "jwt" {
  name        = "${var.project}/jwt-secrets"
  description = "JWT access and refresh signing secrets"
}
resource "aws_secretsmanager_secret_version" "jwt" {
  secret_id = aws_secretsmanager_secret.jwt.id
  secret_string = jsonencode({
    JWT_ACCESS_SECRET  = var.db_password != "changeme-in-secrets" ? var.db_password : "dev-access-secret-change-me"
    JWT_REFRESH_SECRET = var.db_password != "changeme-in-secrets" ? var.db_password : "dev-refresh-secret-change-me"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

variable "bedrock_model_id" { default = "anthropic.claude-3-haiku-20240307-v1:0" }

# ---------- Outputs ----------
output "vpc_id" { value = aws_vpc.main.id }
output "rds_endpoint" { value = aws_db_instance.main.endpoint }
output "s3_bucket" { value = aws_s3_bucket.uploads.id }


# ---------- Route 53 ----------
resource "aws_route53_zone" "main" {
  name = "soilsista.org"
  tags = { Name = "${var.project}-dns" }
}



output "route53_zone_id" { value = aws_route53_zone.main.zone_id }
output "route53_name_servers" { value = aws_route53_zone.main.name_servers }
