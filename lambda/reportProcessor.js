const { Pool } = require('pg');
const AWS = require('aws-sdk');

// Configure S3 client (AWS SDK v2 is available natively in Node.js 16/18 Lambda runs)
const s3 = new AWS.S3({
    region: process.env.AWS_REGION || 'us-east-1'
});

exports.handler = async (event) => {
    console.log('Starting report processing job...');

    // 1. Configure Database Connection Pool
    const pool = new Pool({
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_DATABASE,
        password: process.env.DB_PASSWORD,
        port: parseInt(process.env.DB_PORT || '5432', 10),
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
    });

    const bucketName = process.env.AWS_S3_BUCKET;
    if (!bucketName) {
        console.error('AWS_S3_BUCKET environment variable is not defined.');
        await pool.end();
        return { statusCode: 500, body: 'Missing AWS S3 bucket configuration.' };
    }

    try {
        // 2. Fetch all reports with status = 'pending'
        const fetchQuery = `
            SELECT id, file_name, s3_key, status
            FROM reports
            WHERE status = 'pending'
            ORDER BY uploaded_at ASC;
        `;
        const { rows: pendingReports } = await pool.query(fetchQuery);
        console.log(`Found ${pendingReports.length} pending reports to process.`);

        // 3. Process each report
        for (const report of pendingReports) {
            const reportId = report.id;
            const oldKey = report.s3_key;
            console.log(`Processing report ID: ${reportId}, Key: ${oldKey}...`);

            try {
                // Step 3a: Download file from S3
                const s3Params = {
                    Bucket: bucketName,
                    Key: oldKey,
                };
                const s3Data = await s3.getObject(s3Params).promise();
                const fileBody = s3Data.Body.toString('utf-8');

                // Step 3b: Process content (count lines/rows)
                // Filter out empty lines if needed, or count total newlines
                const lines = fileBody.split(/\r?\n/);
                const rowCount = lines.length;
                console.log(`Processed file: ${report.file_name}. Rows/Lines counted: ${rowCount}`);

                // Step 3c: Move S3 object from pending to processed prefix
                // If the key starts with 'pending/', replace it with 'processed/'
                let newKey = oldKey;
                if (oldKey.includes('/pending/')) {
                    newKey = oldKey.replace('/pending/', '/processed/');
                } else if (oldKey.startsWith('pending/')) {
                    newKey = oldKey.replace(/^pending\//, 'processed/');
                } else {
                    newKey = `processed/${oldKey}`;
                }

                console.log(`Moving S3 object: ${oldKey} -> ${newKey}`);
                
                // Copy the S3 object to the new key destination
                await s3.copyObject({
                    Bucket: bucketName,
                    CopySource: encodeURIComponent(`${bucketName}/${oldKey}`),
                    Key: newKey
                }).promise();

                // Delete the original S3 object
                await s3.deleteObject({
                    Bucket: bucketName,
                    Key: oldKey
                }).promise();

                // Step 3d: Update reports status in PostgreSQL database
                const updateSuccessQuery = `
                    UPDATE reports
                    SET status = 'processed',
                        s3_key = $1,
                        processed_at = NOW()
                    WHERE id = $2;
                `;
                await pool.query(updateSuccessQuery, [newKey, reportId]);
                console.log(`Successfully processed and saved report ID: ${reportId}`);

            } catch (itemError) {
                console.error(`Error processing report ID ${reportId}:`, itemError.message);
                
                // Step 3e: Mark report as failed in database upon error
                try {
                    const updateFailQuery = `
                        UPDATE reports
                        SET status = 'failed',
                            processed_at = NOW()
                        WHERE id = $1;
                    `;
                    await pool.query(updateFailQuery, [reportId]);
                    console.log(`Marked report ID ${reportId} as failed in DB.`);
                } catch (dbError) {
                    console.error(`Fatal: Failed to mark report ID ${reportId} as failed in DB:`, dbError.message);
                }
            }
        }

        console.log('Report processing job finished.');
        return {
            statusCode: 200,
            body: `Processed ${pendingReports.length} files.`
        };

    } catch (err) {
        console.error('Fatal job failure:', err.message);
        return {
            statusCode: 500,
            body: `Job failed: ${err.message}`
        };
    } finally {
        // 4. Close database pool connection cleanly
        await pool.end();
    }
};
