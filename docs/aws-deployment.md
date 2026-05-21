# AWS Deployment Guide

This guide details the step-by-step procedure to deploy the **Team Report Management System** in a production-ready AWS environment.

---

## 1. IAM Permissions

To run securely, configure appropriate IAM Roles for the EC2 Instance (hosting the backend API) and the Lambda function (processing the reports).

### 1.1 EC2 Instance IAM Role
Create an IAM Role `team-reports-ec2-role` with the service principal `ec2.amazonaws.com`.
Attach a policy with the following permissions:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject"
      ],
      "Resource": "arn:aws:s3:::team-reports-bucket/pending/*"
    }
  ]
}
```

### 1.2 Lambda Execution Role
Create an IAM Role `team-reports-lambda-role` with the service principal `lambda.amazonaws.com`.
Attach the AWS-managed policy `AWSLambdaBasicExecutionRole` (for CloudWatch Logs) and an inline policy for S3 and RDS access:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::team-reports-bucket/*"
    }
  ]
}
```

---

## 2. Amazon S3 Setup

Create a secure private S3 Bucket to hold report files.

1. Open the Amazon S3 Console and click **Create bucket**.
2. Set **Bucket name** to `team-reports-bucket` (names must be globally unique).
3. Select the AWS Region (must match your application region, e.g., `us-east-1`).
4. Keep **Block all public access** enabled to prevent public access.
5. Enable S3 **Bucket Key** encryption for server-side encryption.
6. Create two logical folder paths inside the bucket (optional, created on first upload):
   - `pending/`
   - `processed/`

---

## 3. Amazon RDS (PostgreSQL) Setup

1. Open the Amazon RDS Console and click **Create database**.
2. Select **Standard create** -> **PostgreSQL**.
3. Under Templates, choose **Free Tier** (or **Dev/Test** for production workloads).
4. Configure DB Instance settings:
   - **DB instance identifier**: `team-reports-db`
   - **Master username**: `postgres`
   - **Master password**: *Choose a secure password*
5. Select a DB instance class (e.g., `db.t4g.micro`).
6. Under Connectivity:
   - Keep **Public access** disabled (recommended for security; EC2 will connect privately).
   - Create or assign a security group `team-reports-rds-sg`.
7. Under Additional configuration:
   - Set **Initial database name** to `team_reports`.
8. Create the Database.
9. Edit the inbound rules of the security group `team-reports-rds-sg`:
   - Allow inbound traffic on port `5432` originating ONLY from the EC2 Instance security group `team-reports-ec2-sg` and the Lambda Security Group.

---

## 4. Amazon EC2 Deployment (Backend API)

1. Launch an EC2 Instance (Amazon Linux 2023 or Ubuntu 22.04 LTS).
2. Attach Security Group `team-reports-ec2-sg`:
   - Inbound HTTP (`80`) and HTTPS (`443`) from anywhere.
   - Inbound SSH (`22`) from your IP address.
3. Attach the IAM Instance Profile `team-reports-ec2-role` created in Step 1.1 to the EC2 Instance.
4. SSH into the instance and configure the runtime environment:
   ```bash
   # Update packages
   sudo apt update && sudo apt upgrade -y

   # Install Node.js (Node 18 LTS)
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install PM2 globally
   sudo npm install -y pm2 -g
   ```
5. Clone the project and configure the `.env` file under `backend/`:
   ```bash
   PORT=3000
   DB_USER=postgres
   DB_HOST=<RDS_ENDPOINT_URL>
   DB_DATABASE=team_reports
   DB_PASSWORD=<RDS_PASSWORD>
   DB_PORT=5432
   AWS_REGION=us-east-1
   AWS_S3_BUCKET=team-reports-bucket
   ```
6. Install dependencies and start the app with PM2:
   ```bash
   cd backend
   npm install --production
   pm2 start src/server.js --name "team-report-api"
   pm2 startup
   pm2 save
   ```

---

## 5. Application Load Balancer (ALB) Setup

To expose the backend securely and support auto-scaling or domain certificates:

1. Open the EC2 Console -> **Target Groups** -> **Create target group**.
   - Target type: **Instances**.
   - Port: `3000` (where backend is running).
   - Health check path: `/health`.
   - Register your EC2 instance.
2. Go to **Load Balancers** -> **Create load balancer** -> **Application Load Balancer**.
   - Scheme: **Internet-facing**.
   - Listeners:
     - HTTP on port `80` (redirects to HTTPS).
     - HTTPS on port `443` (forwards to Target Group).
   - Configure Security Groups: Allow inbound `80` and `443` traffic.
   - Attach your SSL Certificate (issued via AWS Certificate Manager).

---

## 6. AWS Lambda Deployment (Report Processor)

1. Navigate to the local `lambda/` directory, install packages, and create a ZIP file:
   ```bash
   cd lambda
   npm install
   zip -r reportProcessor.zip reportProcessor.js node_modules/
   ```
2. Open the AWS Lambda Console and click **Create function**.
   - Choose **Author from scratch**.
   - Runtime: **Node.js 18.x** or **Node.js 20.x**.
   - Execution role: Choose **Use an existing role** and select `team-reports-lambda-role` (created in Step 1.2).
3. Upload the ZIP deployment package:
   - Inside the Code tab, click **Upload from** -> **.zip file** -> Select `reportProcessor.zip`.
4. Configure Lambda Environment Variables under the Configuration tab:
   - `DB_USER` = `postgres`
   - `DB_HOST` = `<RDS_ENDPOINT_URL>`
   - `DB_DATABASE` = `team_reports`
   - `DB_PASSWORD` = `<RDS_PASSWORD>`
   - `DB_PORT` = `5432`
   - `DB_SSL` = `true` (enables secure SSL connection to RDS PostgreSQL)
   - `AWS_S3_BUCKET` = `team-reports-bucket`
   - `AWS_REGION` = `us-east-1`
5. Configure Lambda VPC Connectivity (highly recommended for private RDS connections):
   - Under Configuration -> **VPC**, attach the Lambda function to the same private subnets as the RDS Database.
   - Attach a security group allowing outbound traffic to port `5432`.

---

## 7. Amazon EventBridge Setup (Scheduled Trigger)

Configure EventBridge to execute the Lambda function every 1 minute as requested.

1. Open the Amazon EventBridge Console -> **Rules** -> **Create rule**.
2. Enter name: `team-reports-processor-trigger`.
3. Rule type: **Schedule**.
4. Define schedule:
   - Select **A fine-grained schedule that runs at a specific time (cron expression)**.
   - Cron expression:
     ```cron
     cron(* * * * ? *)
     ```
     *(This translates to "Run every minute of every day" in AWS EventBridge scheduler syntax)*.
5. Set Target:
   - Target type: **AWS Service**.
   - Select **Lambda function**.
   - Select your deployed Lambda function (`reportProcessor`).
6. Click **Create rule**. This will automatically grant permission to EventBridge to invoke the Lambda function.
