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
  cidr_block = "10.0.${10 + count.index}.0/24"
  availability_zone = data.aws_availability_zones.available.names[count.index]
  tags = { Name = "${var.project}-private-${count.index}" }
}

data "aws_availability_zones" "available" { state = "available" }

resource "aws_internet_gateway" "gw" { vpc_id = aws_vpc.main.id }
resource "aws_nat_gateway" "nat" {
  count             = 1
  allocation_id     = aws_eip.nat[count.index].id
  subnet_id         = aws_subnet.public[0].id
}
resource "aws_eip" "nat" {
  count  = 1
  domain = "vpc"
}

resource "aws_route_table" "private" {
  count = 2
  vpc_id = aws_vpc.main.id
  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = aws_nat_gateway.nat[0].id
  }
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
  name   = "${var.project}-alb-sg"
  ingress = [
    {
      protocol         = "tcp"
      from_port        = 80
      to_port          = 80
      cidr_blocks      = ["0.0.0.0/0"]
      ipv6_cidr_blocks = []
      prefix_list_ids  = []
      security_groups  = []
      self             = false
      description      = "HTTP"
    },
    {
      protocol         = "tcp"
      from_port        = 443
      to_port          = 443
      cidr_blocks      = ["0.0.0.0/0"]
      ipv6_cidr_blocks = []
      prefix_list_ids  = []
      security_groups  = []
      self             = false
      description      = "HTTPS"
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
  tags = { Name = "${var.project}-alb-sg" }
}
resource "aws_security_group" "ecs" {
  vpc_id = aws_vpc.main.id
  name   = "${var.project}-ecs-sg"
  ingress = [
    {
      protocol         = "tcp"
      from_port        = 8080
      to_port          = 8080
      cidr_blocks      = []
      ipv6_cidr_blocks = []
      prefix_list_ids  = []
      security_groups  = [aws_security_group.alb.id]
      self             = false
      description      = "Backend from ALB"
    },
    {
      protocol         = "tcp"
      from_port        = 3000
      to_port          = 3000
      cidr_blocks      = []
      ipv6_cidr_blocks = []
      prefix_list_ids  = []
      security_groups  = [aws_security_group.alb.id]
      self             = false
      description      = "Frontend from ALB"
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
  tags = { Name = "${var.project}-ecs-sg" }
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
      security_groups  = [aws_security_group.ecs.id]
      self             = false
      description      = "PostgreSQL from ECS"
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

# ---------- ECS ----------
resource "aws_ecs_cluster" "main" { name = "${var.project}-${var.environment}" }
resource "aws_cloudwatch_log_group" "backend" { name = "/ecs/${var.project}-backend" }
resource "aws_cloudwatch_log_group" "frontend" { name = "/ecs/${var.project}-frontend" }

# ---------- RDS ----------
resource "aws_db_subnet_group" "main" {
  name = "${var.project}-db-subnet-group"
  subnet_ids = aws_subnet.private[*].id
  lifecycle {
    ignore_changes = [subnet_ids]
  }
}
resource "aws_db_instance" "main" {
  identifier = "${var.project}-${var.environment}-db"
  engine = "postgres"
  engine_version = "18.3"
  instance_class = "db.t3.micro"
  allocated_storage = 20
  db_name = var.db_name
  username = var.db_username
  password = var.db_password
  db_subnet_group_name = aws_db_subnet_group.main.id
  vpc_security_group_ids = [aws_security_group.rds.id]
  skip_final_snapshot = true
  tags = { Name = "${var.project}-db" }
  lifecycle {
    ignore_changes = [vpc_security_group_ids]
  }
}

# ---------- S3 ----------
resource "aws_s3_bucket" "uploads" {
  bucket = "${var.project}-uploads-${var.environment}"
  tags = { Name = "${var.project}-uploads" }
}
resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket = aws_s3_bucket.uploads.id
  block_public_acls = true
  block_public_policy = true
}

# ---------- ECR ----------
resource "aws_ecr_repository" "backend" {
  name = "${var.project}-backend"
}
resource "aws_ecr_repository" "frontend" {
  name = "${var.project}-frontend"
}

# ---------- IAM ----------
resource "aws_iam_role" "ecs_task_execution" {
  name = "${var.project}-ecs-task-execution-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role" "ecs_task" {
  name = "${var.project}-ecs-task-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "ecs_task" {
  name   = "${var.project}-ecs-task-policy"
  role   = aws_iam_role.ecs_task.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:PutObjectAcl",
          "bedrock:InvokeModel",
          "secretsmanager:GetSecretValue",
        ]
        Resource = "*"
      },
    ]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_task_execution" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# ---------- ALB ----------
resource "aws_lb" "main" {
  name               = "${var.project}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = aws_subnet.public[*].id
  enable_deletion_protection = false

  access_logs {
    bucket  = aws_s3_bucket.uploads.id
    prefix  = "alb-logs"
    enabled = false
  }

  tags = { Name = "${var.project}-alb" }
}

resource "aws_lb_target_group" "backend" {
  lifecycle {
    ignore_changes = [health_check]
  }
  name     = "${var.project}-backend-tg"
  port     = 8080
  protocol = "HTTP"
  vpc_id   = aws_vpc.main.id
  target_type = "ip"
  health_check {
    path = "/health"
    interval = 30
    timeout = 5
    healthy_threshold = 2
    unhealthy_threshold = 3
  }
  tags = { Name = "${var.project}-backend-tg" }
}

resource "aws_lb_target_group" "frontend" {
  lifecycle {
    ignore_changes = [health_check]
  }
  name     = "${var.project}-frontend-tg"
  port     = 3000
  protocol = "HTTP"
  vpc_id   = aws_vpc.main.id
  target_type = "ip"
  health_check {
    path = "/"
    interval = 30
    timeout = 5
    healthy_threshold = 2
    unhealthy_threshold = 3
  }
  tags = { Name = "${var.project}-frontend-tg" }
}

resource "aws_lb_listener" "main" {
  load_balancer_arn = aws_lb.main.id
  port              = 80
  protocol          = "HTTP"
  default_action {
    type = "forward"
    target_group_arn = aws_lb_target_group.frontend.id
  }
}

resource "aws_lb_listener_rule" "backend" {
  listener_arn = aws_lb_listener.main.id
  priority     = 100
  action {
    type = "forward"
    target_group_arn = aws_lb_target_group.backend.id
  }
  condition {
    path_pattern {
      values = ["/api/*"]
    }
  }
}

# ---------- ECS Task Definitions ----------
resource "aws_ecs_task_definition" "backend" {
  family                   = "${var.project}-backend"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = 256
  memory                   = 512
  execution_role_arn       = aws_iam_role.ecs_task_execution.arn
  container_definitions = jsonencode([
    {
      name      = "backend"
      image     = aws_ecr_repository.backend.repository_url
      portMappings = [
        { containerPort = 8080, hostPort = 8080, protocol = "tcp" },
      ]
      essential = true
      environment = [
        { name = "PORT", value = "8080" },
        { name = "NODE_ENV", value = "production" },
        { name = "CORS_ORIGIN", value = var.frontend_domain != null ? var.frontend_domain : "http://localhost:3000" },
      ]
      secrets = [
        { name = "DATABASE_URL", valueFrom = aws_secretsmanager_secret.db.arn },
        { name = "JWT_ACCESS_SECRET", valueFrom = aws_secretsmanager_secret.jwt.arn },
        { name = "JWT_REFRESH_SECRET", valueFrom = aws_secretsmanager_secret.jwt.arn },
      ]
      environment = [
        { name = "PORT", value = "8080" },
        { name = "NODE_ENV", value = "production" },
        { name = "CORS_ORIGIN", value = var.frontend_domain != null ? var.frontend_domain : "http://localhost:3000" },
        { name = "AWS_REGION", value = var.aws_region },
        { name = "S3_BUCKET", value = aws_s3_bucket.uploads.id },
        { name = "BEDROCK_MODEL_ID", value = var.bedrock_model_id },
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group" = aws_cloudwatch_log_group.backend.name
          "awslogs-region" = var.aws_region
          "awslogs-stream-prefix" = "backend"
        }
      }
    },
  ])
}

resource "aws_ecs_task_definition" "frontend" {
  family                   = "${var.project}-frontend"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = 256
  memory                   = 512
  execution_role_arn       = aws_iam_role.ecs_task_execution.arn
  container_definitions = jsonencode([
    {
      name      = "frontend"
      image     = aws_ecr_repository.frontend.repository_url
      portMappings = [
        { containerPort = 3000, hostPort = 3000, protocol = "tcp" },
      ]
      essential = true
      secrets = [],
      environment = [
        { name = "NEXT_PUBLIC_API_URL", value = "http://${aws_lb.main.dns_name}/api" },
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group" = aws_cloudwatch_log_group.frontend.name
          "awslogs-region" = var.aws_region
          "awslogs-stream-prefix" = "frontend"
        }
      }
    },
  ])
}

# ---------- ECS Services ----------
resource "aws_ecs_service" "backend" {
  name            = "${var.project}-backend-service"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = 1
  launch_type     = "FARGATE"
  network_configuration {
    subnets         = aws_subnet.private[*].id
    security_groups = [aws_security_group.ecs.id]
    assign_public_ip = false
  }
  load_balancer {
    target_group_arn = aws_lb_target_group.backend.id
    container_name   = "backend"
    container_port   = 8080
  }
  depends_on = [aws_lb_listener_rule.backend]
}

resource "aws_ecs_service" "frontend" {
  name            = "${var.project}-frontend-service"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.frontend.arn
  desired_count   = 1
  launch_type     = "FARGATE"
  network_configuration {
    subnets         = aws_subnet.private[*].id
    security_groups = [aws_security_group.ecs.id]
    assign_public_ip = false
  }
  load_balancer {
    target_group_arn = aws_lb_target_group.frontend.id
    container_name   = "frontend"
    container_port   = 3000
  }
}

# ---------- Secrets Manager ----------
resource "aws_secretsmanager_secret" "db" {
  name = "${var.project}/db-url"
  description = "Database connection string"
}
resource "aws_secretsmanager_secret_version" "db" {
  secret_id     = aws_secretsmanager_secret.db.id
  secret_string = "postgresql://${var.db_username}:${var.db_password}@${aws_db_instance.main.endpoint}:5432/${var.db_name}"
}

resource "aws_secretsmanager_secret" "jwt" {
  name = "${var.project}/jwt-secrets"
  description = "JWT access and refresh signing secrets"
}
resource "aws_secretsmanager_secret_version" "jwt" {
  secret_id     = aws_secretsmanager_secret.jwt.id
  secret_string = jsonencode({
    JWT_ACCESS_SECRET     = var.db_password != "changeme-in-secrets" ? var.db_password : "dev-access-secret-change-me"
    JWT_REFRESH_SECRET    = var.db_password != "changeme-in-secrets" ? var.db_password : "dev-refresh-secret-change-me"
  })
}

variable "bedrock_model_id" { default = "anthropic.claude-3-haiku-20240307-v1:0" }

# ---------- Outputs ----------
output "vpc_id" { value = aws_vpc.main.id }
output "rds_endpoint" { value = aws_db_instance.main.endpoint }
output "s3_bucket" { value = aws_s3_bucket.uploads.id }
output "ecs_cluster" { value = aws_ecs_cluster.main.id }
output "alb_dns" { value = aws_lb.main.dns_name }
output "alb_arn" { value = aws_lb.main.arn }
output "ecr_backend_url" { value = aws_ecr_repository.backend.repository_url }
output "ecr_frontend_url" { value = aws_ecr_repository.frontend.repository_url }
output "backend_service_name" { value = aws_ecs_service.backend.name }
output "frontend_service_name" { value = aws_ecs_service.frontend.name }
output "cluster_name" { value = aws_ecs_cluster.main.name }

# ---------- Route 53 ----------
resource "aws_route53_zone" "main" {
  name = "soilsista.org"
  tags = { Name = "${var.project}-dns" }
}

resource "aws_route53_record" "frontend" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "soilsista.org"
  type    = "A"
  alias {
    name                   = aws_lb.main.dns_name
    zone_id                = aws_lb.main.zone_id
    evaluate_target_health = true
  }
}

resource "aws_route53_record" "backend" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "api.soilsista.org"
  type    = "A"
  alias {
    name                   = aws_lb.main.dns_name
    zone_id                = aws_lb.main.zone_id
    evaluate_target_health = true
  }
}

output "route53_zone_id" { value = aws_route53_zone.main.zone_id }
output "route53_name_servers" { value = aws_route53_zone.main.name_servers }
