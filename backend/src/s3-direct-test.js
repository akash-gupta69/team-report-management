require('dotenv').config();
const AWS = require('aws-sdk');

AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'ap-south-1'
});

const s3 = new AWS.S3();

const test = async () => {
    try {
        console.log('Testing direct listObjects...');
        const data = await s3.listObjects({ Bucket: 'team-report-storage100', MaxKeys: 5 }).promise();
        console.log('Success!', data);
    } catch (err) {
        console.error('Direct Test Failed:', err);
    }
};

test();
