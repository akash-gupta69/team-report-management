require('dotenv').config();
const { Pool } = require('pg');
const AWS = require('aws-sdk');

const BASE_URL = 'http://localhost:3000';

// Pool settings matching backend .env
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_DATABASE || 'team_reports',
    password: process.env.DB_PASSWORD || '',
    port: parseInt(process.env.DB_PORT || '5432', 10),
});

// S3 settings matching backend .env
const config = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'ap-south-1'
};
AWS.config.update(config);

const s3 = new AWS.S3();
const bucketName = 'team-report-storage100';

const runTest = async () => {
    try {
        console.log('=== STARTING AWS INTEGRATION UPLOAD TEST ===');
        console.log('AWS Config being used (excluding secrets):');
        console.log('  Region:', config.region);
        console.log('  Bucket:', bucketName);

        // 1. Prepare form data payload
        const formData = new FormData();
        const testContent = `AWS Integration Test file content created at ${new Date().toISOString()}`;
        const fileBlob = new Blob([testContent], { type: 'text/plain' });
        
        formData.append('file', fileBlob, 'aws_integration_test.txt');
        formData.append('team_id', '1');       // Seeded Team: Cloud Architecture
        formData.append('uploaded_by', '1');  // Seeded Employee: Alice Smith

        console.log('\nSending POST /upload-report request...');
        const response = await fetch(`${BASE_URL}/upload-report`, {
            method: 'POST',
            body: formData,
        });

        const data = await response.json();
        console.log('API Response Status:', response.status);
        console.log('API Response Data:', data);

        if (response.status !== 201) {
            throw new Error(`API returned status ${response.status}: ${JSON.stringify(data)}`);
        }

        const s3Key = data.report.s3_key;
        const reportId = data.report.id;
        console.log(`\nUpload succeeded! S3 Key: ${s3Key}, Database Report ID: ${reportId}`);

        if (!s3Key.startsWith('team-1/pending/')) {
            throw new Error(`S3 key does not start with expected prefix team-1/pending/: ${s3Key}`);
        }
        console.log('Confirmed: S3 key matches expected team-1/pending/ folder hierarchy.');

        // 2. Verify Database entry exists
        console.log('\nVerifying database entry...');
        const dbRes = await pool.query('SELECT * FROM reports WHERE id = $1', [reportId]);
        if (dbRes.rows.length === 0) {
            throw new Error(`Database entry not found for report ID ${reportId}`);
        }
        console.log('Database entry found:', dbRes.rows[0]);

        // 3. Verify S3 File exists
        console.log('\nVerifying file in S3 pending folder...');
        const s3Params = {
            Bucket: bucketName,
            Key: s3Key,
        };
        const s3Meta = await s3.headObject(s3Params).promise();
        console.log('S3 Metadata verified successfully!');
        console.log('Content Length:', s3Meta.ContentLength, 'bytes');
        console.log('Content Type:', s3Meta.ContentType);

        console.log('\n=== AWS INTEGRATION UPLOAD TEST SUCCEEDED! ===');
        setTimeout(() => {
            pool.end();
            process.exit(0);
        }, 500);

    } catch (err) {
        console.error('\n!!! TEST FAILED !!!', err.message);
        if (err.stack) {
            console.error(err.stack);
        }
        setTimeout(() => {
            pool.end();
            process.exit(1);
        }, 500);
    }
};

runTest();
