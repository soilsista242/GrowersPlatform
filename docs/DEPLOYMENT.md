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

## 9. Custom Domain Setup (Route53 + CloudFront + ACM)

This section describes connecting a custom domain (e.g., `soilsista.example.com`) to the AWS deployment.

### Prerequisites
- A registered domain (via Route53, Namecheap, GoDaddy, etc.)
- Access to the domain's DNS registrar to change nameservers or add records
- AWS account with Route53, ACM, and CloudFront permissions

### Step 9.1: Create a Route53 Hosted Zone

If your domain is registered in Route53, the hosted zone is created automatically. Otherwise:

1. Go to **Route53 → Hosted zones → Create hosted zone**
2. Domain name: `soilsista.example.com`
3. Type: Public hosted zone
4. Note the **4 name servers** assigned to the zone

If your domain is registered elsewhere, log in to your registrar and replace the domain's nameservers with the 4 Route53 name servers. Propagation can take up to 48 hours.

### Step 9.2: Request an SSL/TLS Certificate (ACM)

CloudFront requires an ACM certificate in the **us-east-1 (N. Virginia)** region.

1. Go to **AWS Certificate Manager (ACM)** → **Request a certificate**
2. Select **Public certificate** → Request a public certificate
3. Add domain names:
   - `soilsista.example.com`
   - `*.soilsista.example.com` (optional, for subdomains)
4. Validation method: **DNS validation**
5. Request the certificate
6. ACM will provide CNAME records for DNS validation. Add them to your Route53 hosted zone (or your registrar's DNS).
7. Wait for the certificate status to change to **Issued** (typically 5–30 minutes).

### Step 9.3: Update CloudFront Distribution with Custom Domain

1. Go to **CloudFront → Distributions → Select your distribution → Edit**
2. **Alternate domain names (CNAMEs)**: Add `soilsista.example.com` (and `api.soilsista.example.com` if using a separate API subdomain)
3. **SSL/TLS certificate**: Select **Custom SSL certificate** and choose the ACM certificate issued in Step 9.2
4. **Default root object**: Set to `index.html` (for Next.js app router)
5. Save changes

### Step 9.4: Create Route53 DNS Records

In the Route53 hosted zone for `soilsista.example.com`:

| Record Name | Record Type | Value | Alias? |
|-------------|-------------|-------|--------|
| `soilsista.example.com` | A | CloudFront distribution domain name (e.g., `d1234567890.cloudfront.net`) | Yes |
| `soilsista.example.com` | AAAA | CloudFront distribution domain name | Yes |
| `www.soilsista.example.com` | CNAME | `soilsista.example.com` | No |

To create an alias record:
1. Route53 → Hosted zones → `soilsista.example.com` → **Create record**
2. Record name: leave blank (apex) or `www`
3. Record type: A → **Alias** toggle ON
4. Alias target: Select **CloudFront distribution** and choose your distribution
5. Create record

### Step 9.5: Update Backend Environment Variables

Update `packages/backend/.env` (or Secrets Manager secret `soilsista/env`):

```
FRONTEND_URL=https://soilsista.example.com
CORS_ORIGIN=https://soilsista.example.com
```

If using a separate API subdomain (`api.soilsista.example.com`), set:
```
CORS_ORIGIN=https://soilsista.example.com
NEXT_PUBLIC_API_URL=https://api.soilsista.example.com/api
```

### Step 9.6: Update Frontend Environment Variables

Update `packages/frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=https://soilsista.example.com/api
NEXT_PUBLIC_MAP_TILES=https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}
```

### Step 9.7: Update GitHub Secrets

Add/update these secrets in the GitHub repository (`Settings → Secrets and variables → Actions`):

- `CORS_ORIGIN` → `https://soilsista.example.com`
- `FRONTEND_URL` → `https://soilsista.example.com`
- `NEXT_PUBLIC_API_URL` → `https://soilsista.example.com/api`

The CI/CD workflow will rebuild and redeploy with the new environment variables on the next merge to `main`.

### Step 9.8: Verify the Custom Domain

1. Open `https://soilsista.example.com` in a browser
2. Confirm the padlock icon (HTTPS) is present and the certificate is valid
3. Complete the farmer onboarding flow end to end
4. Verify API calls succeed: open browser dev tools → Network → confirm requests to `https://soilsista.example.com/api/...` return 200, not CORS errors
5. Verify the staff dashboard loads at `https://soilsista.example.com/staff`

### Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| `ERR_NAME_NOT_RESOLVED` | DNS not propagated | Wait up to 48h; verify nameservers at registrar |
| `ERR_CERT_COMMON_NAME_INVALID` | Wrong/missing ACM cert on CloudFront | Add correct alternate domain names and select ACM cert in CloudFront |
| CORS error on API calls | `CORS_ORIGIN` mismatch | Ensure `CORS_ORIGIN` matches the frontend domain exactly (https + domain) |
| CloudFront 403 on domain | S3/Origin Access Control misconfigured | Ensure CloudFront origin points to ALB, not S3 directly |
| Certificate still "Pending validation" | DNS validation CNAME not added | Add the CNAME records ACM provided to your DNS zone |

### Architecture with Custom Domain

```
┌─────────────────┐
│  soilsista.example.com (User browser)
└─────────┬───────┘
          │ HTTPS
          ▼
┌─────────────────────────────────┐
│  Route53 (Alias A/AAAA record)  │
└─────────┬───────────────────────┘
          │
          ▼
┌─────────────────────────────────┐
│  CloudFront (Custom domain + ACM│
│  SSL, edge caching, WAF-ready)  │
└─────────┬───────────────────────┘
          │ HTTPS
          ▼
┌─────────────────────────────────┐
│  Application Load Balancer      │
│  (Frontend:3000, Backend:8080)  │
└─────────┬──────┬────────────────┘
          │      │
          ▼      ▼
┌───────────────┐  ┌───────────────┐
│ Next.js Fargate│  │ Express Fargate │
└───────────────┘  └───────────────┘
```

