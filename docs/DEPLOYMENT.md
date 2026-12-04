# Soil Sista — AWS Deployment Guide (Phase 1)

## Prerequisites
- AWS account with IAM user (programmatic access: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`)
- AWS CLI v2 configured (`aws configure`)
- Terraform >= 1.5
- Docker, Node.js >= 20
- GitHub repo: `https://github.com/soilsista242/GrowersPlatform`
- Domain (optional): `soilsista.example.com` + Route53 hosted zone

## 1. Infrastructure as Code (Terraform)

Created in `infrastructure/terraform/`. Provision:

### Networking
- VPC with public + private subnets (2 AZs)
- Internet Gateway, NAT Gateway (private subnets), Route Tables
- Security Groups: ALB (80/443), ECS tasks (ingress from ALB only), RDS (5432 from ECS sg)

### Database
- Amazon RDS PostgreSQL 15 (Multi-AZ optional for prod; single-AZ ok for pilot)
- DB name: `soilsista`, username/password in Secrets Manager
- Backup retention 7 days

### Storage
- S3 bucket `soilsista-uploads-<account>` (private, versioning off, encryption SSE-S3)
- CORS restricted to frontend domain
- Lifecycle: none required for pilot

### Compute
- ECS cluster (Fargate)
- Two task definitions: `backend` (Express) and `frontend` (Next.js)
- Application Load Balancer + Target Groups (frontend:80, backend:8080)
- CloudFront distribution in front of ALB (edge TLS, optional custom domain)
- Route53 A/AAAA alias to CloudFront (if domain)

### Secrets (Secrets Manager)
- `soilsista/db-url` — PostgreSQL connection string
- `soilsista/jwt-secret` — access token signing secret
- `soilsista/jwt-refresh-secret` — refresh token secret
- `soilsista/aws-region`, `soilsista/bedrock-model-id`
- S3 bucket name

### IAM
- ECS task execution role (pull images, send logs to CloudWatch)
- ECS task role (Read S3, Bedrock InvokeModel, Secrets Manager read)
- GitHub Actions OIDC role (deploy permissions) OR use static credentials in repo secrets

## 2. Container Images
- `backend`: `Dockerfile` at `packages/backend/Dockerfile`, port 8080
- `frontend`: `Dockerfile` at `packages/frontend/Dockerfile`, port 3000 (Next.js standalone output)

Build & push to Amazon ECR:
```
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-east-1.amazonaws.com
docker build -t soilsista-backend packages/backend
docker tag soilsista-backend:latest <account>.dkr.ecr.us-east-1.amazonaws.com/soilsista-backend:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/soilsista-backend:latest
```
(same for frontend → `soilsista-frontend`)

## 3. Database Migrations
Run Prisma migrations on deploy (ECS one-off task or GitHub Actions):
```
npx prisma migrate deploy
```
Backend applies migrations on startup (`prisma migrate deploy` in entrypoint).

## 4. GitHub Actions CI/CD (`.github/workflows/deploy.yml`)

Jobs:
1. **lint + typecheck + test** (frontend + backend)
2. **build & push images** to ECR (on push to main)
3. **deploy** — update ECS services with new image tags; run migrations

Required GitHub Secrets:
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION` (e.g., us-east-1)
- `ECR_REGISTRY` (`<account>.dkr.ecr.<region>.amazonaws.com`)
- `ECS_CLUSTER`, `ECS_SERVICE_BACKEND`, `ECS_SERVICE_FRONTEND`
- `DB_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`
- `BEDROCK_MODEL_ID`

## 5. Environment Variables

Backend (`packages/backend/.env`):
```
PORT=8080
DATABASE_URL=postgresql://...
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d
S3_BUCKET=soilsista-uploads-<account>
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
FRONTEND_URL=https://soilsista.example.com
CORS_ORIGIN=https://soilsista.example.com
```

Frontend (`packages/frontend/.env.local`):
```
NEXT_PUBLIC_API_URL=https://api.soilsista.example.com/api
NEXT_PUBLIC_MAP_TILES=https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}
```

## 6. Deployment Steps (first time)

1. Clone repo: `git clone https://github.com/soilsista242/GrowersPlatform.git`
2. `cd GrowersPlatform`
3. `cd infrastructure/terraform && terraform init && terraform plan -out=tfplan && terraform apply tfplan`
4. Note outputs: ECR repo URIs, ALB DNS, CloudFront domain, Secrets Manager secret IDs
5. Fill GitHub repo Secrets (above)
6. Push to `main` → GitHub Actions builds, pushes images, runs migrations, deploys ECS
7. Verify: open CloudFront domain, complete onboarding, check staff dashboard

## 7. Rollback
- Revert ECS service image tag to previous version via GitHub Actions `deploy` job with `rollback=true` or AWS Console.
- Database migrations are additive in Phase 1; roll back app code only.

## 8. Monitoring & Logs
- CloudWatch Logs: `/ecs/soilsista-backend`, `/ecs/soilsista-frontend`
- CloudWatch Alarms: ECS CPU/memory, ALB 5xx, RDS connections
- S3 access logs for upload bucket
