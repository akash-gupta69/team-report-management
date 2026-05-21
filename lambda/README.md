# AWS Lambda Report Processor

This folder contains the source code for the AWS Lambda function that processes report files uploaded to S3.

## Overview
This function is designed to run on a scheduled event rule (e.g. via AWS EventBridge) to execute batch processing of team reports:
1. Connects to the PostgreSQL database (hosted in RDS).
2. Selects all reports where `status = 'pending'`.
3. Downloads the matching files from S3 using the saved `s3_key`.
4. Counts the number of rows/lines in each file.
5. Copies the file from the `pending/` S3 folder to the `processed/` S3 folder, then deletes the original file.
6. Updates the database record status to `processed` and logs `processed_at = NOW()`.
7. Handles individual file errors gracefully and updates status to `failed` for that report to avoid blocking other reports.

## Prerequisites
- Node.js installed locally.
- Active PostgreSQL database.
- AWS S3 bucket.

## Environment Variables
The Lambda function relies on the following environment variables:
- `DB_USER` - Database username
- `DB_HOST` - Database hostname (RDS endpoint)
- `DB_DATABASE` - Database name (`team_reports`)
- `DB_PASSWORD` - Database password
- `DB_PORT` - Database port (default `5432`)
- `DB_SSL` - Set to `true` to enable SSL database connections (highly recommended for RDS connection security)
- `AWS_REGION` - AWS Region (e.g. `us-east-1`)
- `AWS_S3_BUCKET` - Name of the S3 bucket containing reports

## Local Installation & Verification
1. Run `npm install` inside the `lambda/` directory to download dependencies:
   ```bash
   cd lambda
   npm install
   ```
2. Build deployment package:
   ```bash
   # ZIP the handler file and node_modules directory
   zip -r reportProcessor.zip reportProcessor.js node_modules
   ```
