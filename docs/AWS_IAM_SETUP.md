# AWS IAM & Credentials Setup Guide (For Beginners)

This guide walks you through creating an AWS IAM user, getting access keys, and adding them to GitHub Secrets so the Soil Sista application can deploy to AWS. It assumes **no prior AWS experience**.

---

## Part 1: Sign in to AWS

### Step 1.1: Open the AWS Console

1. Go to: https://console.aws.amazon.com/
2. Sign in with your AWS account credentials (root user or an existing IAM user with admin permissions).

> **What is the AWS Console?** It's the web dashboard where you manage all AWS services — users, databases, servers, storage, etc.

---

## Part 2: Create an IAM User

An **IAM user** is an identity in AWS that has its own security credentials (access keys) and permissions. You will use this user's keys to let GitHub Actions deploy to AWS.

### Step 2.1: Navigate to IAM

1. In the AWS Console search bar (top), type **IAM** and click the result.
2. You are now in the **IAM** service.
3. In the left sidebar, click **Users**.

> **What is IAM?** Identity and Access Management. It controls who can do what in your AWS account.

### Step 2.2: Create the User

1. Click the **Add users** button (orange, top left).
2. **User name**: Enter `soilsista-github-actions` (or any name you like).
3. **Provide user access to the AWS Management Console**: Check this box if you want the user to log in to the console (optional — we mainly need programmatic access).
4. **Console password**: Select **Custom password** and enter one, or let AWS generate one.
5. **Require password reset**: Uncheck this.
6. Click **Next**.

### Step 2.3: Set Permissions

1. Click **Attach policies directly**.
2. In the search box, type **AdministratorAccess**.
3. Check the box next to **AdministratorAccess**.
4. Click **Next**.

> **What is AdministratorAccess?** It's a policy that gives the user full permission to create and manage all AWS resources. For a pilot project, this is the simplest option. In production, you would create a more restrictive policy.

5. Click **Next**, review the settings, then click **Create user**.

### Step 2.4: Get the Access Keys

After the user is created, you will see a **"Success"** page.

1. Look for the section **Retrieve access keys**.
2. You will see:
   - **Access key ID** (example: `AKIAIOSFODNN7EXAMPLE`)
   - **Secret access key** (example: `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY`)
3. Click **Show** next to the Secret access key to reveal it.
4. **Download the .csv file** by clicking **Download .csv file**. This is the only time you can see the secret key.
5. Click **Done**.

> **⚠️ Important:** Save the Access Key ID and Secret Access Key somewhere safe. You cannot retrieve the Secret Access Key again after this screen. If you lose it, you must create new keys.

---

## Part 3: Configure AWS CLI (Optional but Recommended)

The AWS CLI lets you run AWS commands from your terminal. This is useful for testing and debugging.

### Step 3.1: Install AWS CLI

If you don't have it installed:

**macOS** (with Homebrew):
```bash
brew install awscli
```

**Linux** (Ubuntu/Debian):
```bash
sudo apt update
sudo apt install awscli -y
```

**Windows**: Download the MSI installer from https://aws.amazon.com/cli/

### Step 3.2: Configure Credentials

Run:
```bash
aws configure
```

You will be prompted for four values. Enter them from your downloaded .csv file:

```
AWS Access Key ID [None]: AKIAIOSFODNN7EXAMPLE
AWS Secret Access Key [None]: wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
Default region name [None]: us-east-1
Default output format [None]: json
```

> **Region:** Choose the region closest to you. `us-east-1` (N. Virginia) is common. All resources (RDS, S3, ECS, CloudFront) must be in the same region.

### Step 3.3: Test the Configuration

```bash
aws sts get-caller-identity
```

If it returns your user ID and account number, your credentials work.

---

## Part 4: AWS Resources You Need to Create

Before deploying, you need these AWS resources. The Terraform code in `infrastructure/terraform/main.tf` creates most of them automatically, but you need to know what they are.

| Resource | Purpose | Created by |
|----------|---------|------------|
| VPC | Private network for your resources | Terraform |
| RDS PostgreSQL | Database for farm records | Terraform |
| S3 Bucket | Store farm photos and soil test PDFs | Terraform |
| ECS Cluster | Run your backend and frontend containers | Terraform |
| Application Load Balancer | Route internet traffic to your containers | Terraform |
| CloudFront | CDN with HTTPS (SSL certificate) | Terraform |
| Secrets Manager | Store database password and JWT secrets | You (manual) |

### Step 4.1: Run Terraform

In your terminal, from the repo root:

```bash
cd infrastructure/terraform
terraform init
terraform plan -out=tfplan
terraform apply tfplan
```

This creates the VPC, RDS, S3, ECS cluster, load balancer, and CloudFront distribution.

When it finishes, note the **outputs** (Terraform prints them):
- `vpc_id`
- `rds_endpoint` (e.g., `soilsista-pilot-db.abc123.us-east-1.rds.amazonaws.com`)
- `s3_bucket` (e.g., `soilsista-uploads-pilot-123456789`)
- `ecs_cluster`

You will need these for the next steps.

---

## Part 5: Create Secrets in AWS Secrets Manager

The backend needs secrets that should NOT be in GitHub (database password, JWT keys). AWS Secrets Manager stores them securely.

### Step 5.1: Navigate to Secrets Manager

1. In the AWS Console, search for **Secrets Manager** and open it.
2. Click **Store a new secret**.

### Step 5.2: Create Database Secret

1. **Secret type**: Choose **Other type of secret**.
2. **Key/value pairs**: Add these:
   - `DATABASE_URL` = `postgresql://soilsista:YOUR_DB_PASSWORD@rds-endpoint:5432/soilsista`
   - Replace `YOUR_DB_PASSWORD` and `rds-endpoint` with your actual values from Terraform output.
3. **Secret name**: `soilsista/db-url`
4. Click **Next**, then **Store**.

### Step 5.3: Create JWT Secrets

1. Click **Store a new secret** again.
2. **Secret type**: Other type of secret.
3. Add:
   - `JWT_ACCESS_SECRET` = `a-long-random-string-change-this-in-production` (at least 32 characters)
   - `JWT_REFRESH_SECRET` = `another-long-random-string-change-this-in-production`
4. **Secret name**: `soilsista/jwt-secrets`
5. Click **Next**, then **Store**.

### Step 5.4: Create Bedrock Model ID Secret (Optional)

1. Click **Store a new secret**.
2. Add:
   - `BEDROCK_MODEL_ID` = `anthropic.claude-3-sonnet-20240229-v1:0`
3. **Secret name**: `soilsista/bedrock-model-id`
4. Click **Next**, then **Store**.

---

## Part 6: Create GitHub Secrets

GitHub Secrets let the GitHub Actions workflow access AWS without hardcoding keys in your code.

### Step 6.1: Go to Your Repository

1. Go to: https://github.com/soilsista242/GrowersPlatform
2. Click **Settings** (top right of the repo page).
3. In the left sidebar, click **Secrets and variables** → **Actions**.

### Step 6.2: Add Each Secret

Click **New repository secret** for each of the following:

| Secret Name | Value | Where to get it |
|-------------|-------|-----------------|
| `AWS_ACCESS_KEY_ID` | `AKIA...` | From the IAM user .csv file (Step 2.4) |
| `AWS_SECRET_ACCESS_KEY` | `wJal...` | From the IAM user .csv file (Step 2.4) |
| `AWS_REGION` | `us-east-1` | The region you chose |
| `ECR_REGISTRY` | `123456789012.dkr.ecr.us-east-1.amazonaws.com` | Your AWS account ID + region. Find account ID in AWS Console top right, or run `aws sts get-caller-identity` |
| `ECS_CLUSTER` | `soilsista-pilot` | From Terraform output |
| `ECS_SERVICE_BACKEND` | `soilsista-backend` | ECS service name (created by Terraform or ECS console) |
| `ECS_SERVICE_FRONTEND` | `soilsista-frontend` | ECS service name |
| `DB_URL` | `postgresql://...` | From Secrets Manager `soilsista/db-url` |
| `JWT_SECRET` | `a-long-random-string` | Same as `JWT_ACCESS_SECRET` you created |
| `JWT_REFRESH_SECRET` | `another-long-random-string` | Same as `JWT_REFRESH_SECRET` you created |
| `BEDROCK_MODEL_ID` | `anthropic.claude-3-sonnet-20240229-v1:0` | From Secrets Manager |
| `AWS_ROLE_ARN` | (Optional) | If using OIDC instead of access keys |

### Step 6.3: How to Find Your AWS Account ID

1. Sign in to AWS Console.
2. Look at the top right corner — your account ID (12 digits) is displayed next to your region.
3. Or run: `aws sts get-caller-identity` — the `Account` field is your account ID.

### Step 6.4: ECR Registry URL Format

Your ECR registry URL is:
```
<account-id>.dkr.ecr.<region>.amazonaws.com
```

Example: `123456789012.dkr.ecr.us-east-1.amazonaws.com`

---

## Part 7: Create ECR Repositories

The GitHub Actions workflow pushes Docker images to Amazon ECR (Elastic Container Registry).

### Step 7.1: Navigate to ECR

1. In AWS Console, search for **ECR** and open it.
2. Click **Repositories** in the left sidebar.

### Step 7.2: Create Repositories

1. Click **Create repository**.
2. **Repository name**: `soilsista-backend`
3. Click **Create repository**.
4. Repeat: Create another repository named `soilsista-frontend`.

---

## Part 8: Create ECS Services

The workflow updates ECS services when new images are pushed.

### Step 8.1: Navigate to ECS

1. In AWS Console, search for **ECS** and open it.
2. Click **Clusters** in the left sidebar.
3. You should see your cluster (created by Terraform).

### Step 8.2: Create Services (if not created by Terraform)

If Terraform didn't create the services, you need to create them:

1. Click your cluster name.
2. Click **Create service**.
3. **Launch type**: FARGATE
4. **Task definition**: Create a new task definition for backend (port 8080) and frontend (port 3000).
5. **Service name**: `soilsista-backend` and `soilsista-frontend`
6. Configure load balancer to point to your Application Load Balancer.
7. Click **Create**.

> **Note:** The Terraform code in `infrastructure/terraform/main.tf` creates the ECS cluster, but you may need to create the task definitions and services manually or extend the Terraform to create them.

---

## Part 9: Create CloudFront Distribution (Optional - Custom Domain)

If you want a custom domain with HTTPS:

1. In AWS Console, search for **CloudFront** and open it.
2. Click **Create distribution**.
3. **Origin domain**: Your Application Load Balancer DNS name.
4. **Alternate domain names (CNAMEs)**: `soilsista.example.com`
5. **SSL certificate**: Request or select an ACM certificate in us-east-1.
6. Click **Create distribution**.

---

## Part 10: Deploy the Application

With all secrets in GitHub and AWS resources ready:

1. Make sure your code is on the `main` branch.
2. Push to `main`:
   ```bash
   git push origin main
   ```
3. GitHub Actions will:
   - Run lint, typecheck, and tests
   - Build Docker images
   - Push images to ECR
   - Run Prisma migrations against RDS
   - Deploy to ECS services

4. Check the **Actions** tab in your GitHub repo to see the deployment progress.

5. Once done, open your CloudFront URL (from Terraform output or CloudFront console) to access the application.

---

## Part 11: Troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| `AccessDenied` when deploying | IAM user lacks permissions | Attach `AdministratorAccess` policy to the IAM user |
| `InvalidClientTokenId` | Wrong Access Key ID | Double-check the key in GitHub Secrets |
| `SignatureDoesNotMatch` | Wrong Secret Access Key | Re-create access keys and update GitHub Secrets |
| `Repository does not exist` | ECR repo not created | Create `soilsista-backend` and `soilsista-frontend` in ECR |
| `Database connection failed` | Wrong DB_URL | Check RDS endpoint and password in Secrets Manager |
| `403 Forbidden` on website | CloudFront not configured | Check CloudFront origin points to ALB |

---

## Summary Checklist

- [ ] IAM user created with AdministratorAccess
- [ ] Access Key ID and Secret Access Key downloaded
- [ ] AWS CLI configured and tested (`aws sts get-caller-identity`)
- [ ] Terraform applied (VPC, RDS, S3, ECS cluster created)
- [ ] ECR repositories created (`soilsista-backend`, `soilsista-frontend`)
- [ ] Secrets Manager secrets created (db-url, jwt-secrets, bedrock-model-id)
- [ ] GitHub Secrets added (11 secrets listed above)
- [ ] ECS services created
- [ ] Code pushed to `main` to trigger deployment
