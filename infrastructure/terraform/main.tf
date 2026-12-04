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
  tags = { Name = "${var.project}-${var.environment}-vpc" }
}

resource "aws_subnet" "public" {
  count = 2
  vpc_id = aws_vpc.main.id
  cidr_block = "10.0.${count.index}.0/24"
  availability_zone = data.aws_availability_zones.available.names[count.index]
  map_public_ip_on_launch = true
  tags = { Name = "${var.project}-public-${count.index}" }
}

resource "aws_subnet" "private" {
  count = 2
  vpc_id = aws_vpc.main.id
  cidr_block = "10.0.10.${count.index}.0/24"
  availability_zone = data.aws_availability_zones.available.names[count.index]
  tags = { Name = "${var.project}-private-${count.index}" }
}

data "aws_availability_zones" "available" { state = "available" }

resource "aws_internet_gateway" "gw" { vpc_id = aws_vpc.main.id }
resource "aws_nat_gateway" "nat" {
  count = 1
  allocation_id = aws_eip.nat[count.id].id
  subnet_id = aws_subnet.public[0].id
}
resource "aws_eip" "nat" { count = 1; domain = "vpc" }

resource "aws_route_table" "private" {
  count = 2
  vpc_id = aws_vpc.main.id
  route { cidr_block = "0.0.0.0/0", nat_gateway_id = aws_nat_gateway.nat[0].id }
  tags = { Name = "${var.project}-private-rt-${count.index}" }
}
resource "aws_route_table_association" "private" {
  count = 2
  subnet_id = aws_subnet.private[count.index].id
  route_table_id = aws_route_table.private[count.index].id
}

# ---------- Security Groups ----------
resource "aws_security_group" "alb" {
  vpc_id = aws_vpc.main.id
  name = "${var.project}-alb-sg"
  ingress = [
    { protocol = "tcp", from_port = 80, to_port = 80, cidr_blocks = ["0.0.0.0/0"] },
    { protocol = "tcp", from_port = 443, to_port = 443, cidr_blocks = ["0.0.0.0/0"] },
  ]
  egress = [{ protocol = "-1", from_port = 0, to_port = 0, cidr_blocks = ["0.0.0.0/0"] }]
}
resource "aws_security_group" "ecs" {
  vpc_id = aws_vpc.main.id
  name = "${var.project}-ecs-sg"
  ingress = [
    { protocol = "tcp", from_port = 8080, to_port = 8080, security_groups = [aws_security_group.alb.id] },
    { protocol = "tcp", from_port = 3000, to_port = 3000, security_groups = [aws_security_group.alb.id] },
  ]
  egress = [{ protocol = "-1", from_port = 0, to_port = 0, cidr_blocks = ["0.0.0.0/0"] }]
}
resource "aws_security_group" "rds" {
  vpc_id = aws_vpc.main.id
  name = "${var.project}-rds-sg"
  ingress = [{ protocol = "tcp", from_port = 5432, to_port = 5432, security_groups = [aws_security_group.ecs.id] }]
  egress = [{ protocol = "-1", from_port = 0, to_port = 0, cidr_blocks = ["0.0.0.0/0"] }]
}

# ---------- RDS ----------
resource "aws_db_subnet_group" "main" {
  name = "${var.project}-db-subnet-group"
  subnet_ids = aws_subnet.private[*].id
}
resource "aws_db_instance" "main" {
  identifier = "${var.project}-${var.environment}-db"
  engine = "postgres"
  engine_version = "15.6"
  instance_class = "db.t3.micro"
  allocated_storage = 20
  db_name = var.db_name
  username = var.db_username
  password = var.db_password
  db_subnet_group_name = aws_db_subnet_group.main.id
  vpc_security_group_ids = [aws_security_group.rds.id]
  skip_final_snapshot = true
  tags = { Name = "${var.project}-db" }
}

# ---------- S3 ----------
resource "aws_s3_bucket" "uploads" {
  bucket = "${var.project}-uploads-${var.environment}"
  tags = { Name = "${var.project}-uploads" }
}
resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket = aws_s3_uploads.id
  block_public_acls = true
  block_public_policy = true
}

# ---------- ECS ----------
resource "aws_ecs_cluster" "main" { name = "${var.project}-${var.environment}" }
resource "aws_cloudwatch_log_group" "backend" { name = "/ecs/${var.project}-backend" }
resource "aws_cloudwatch_log_group" "frontend" { name = "/ecs/${var.project}-frontend" }

# ---------- Outputs ----------
output "vpc_id" { value = aws_vpc.main.id }
output "rds_endpoint" { value = aws_db_instance.main.endpoint }
output "s3_bucket" { value = aws_s3_bucket.uploads.id }
output "ecs_cluster" { value = aws_ecs_cluster.main.id }
