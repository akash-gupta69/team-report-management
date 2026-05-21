const s3 = require('../config/aws');
require('dotenv').config();

/**
 * Uploads a file buffer to AWS S3.
 * @param {Buffer} fileBuffer - The buffer of the file.
 * @param {string} originalName - The original name of the file.
 * @param {string} mimeType - The mime type of the file.
 * @returns {Promise<Object>} - Resolves with S3 upload response containing Location and Key.
 */
const uploadToS3 = async (fileBuffer, originalName, mimeType, teamId) => {
    const bucketName = (process.env.AWS_S3_BUCKET || '').trim();
    const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || '').trim();
    const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || '').trim();

    if (!bucketName) {
        throw new Error('AWS S3 Integration Error: AWS_S3_BUCKET environment variable is not defined.');
    }
    if (!accessKeyId) {
        throw new Error('AWS S3 Integration Error: AWS_ACCESS_KEY_ID environment variable is missing or empty.');
    }
    if (!secretAccessKey) {
        throw new Error('AWS S3 Integration Error: AWS_SECRET_ACCESS_KEY environment variable is missing or empty.');
    }

    const cleanFileName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const s3Key = teamId 
        ? `team-${teamId}/pending/${Date.now()}_${cleanFileName}` 
        : `pending/${Date.now()}_${cleanFileName}`;

    const params = {
        Bucket: bucketName,
        Key: s3Key,
        Body: fileBuffer,
        ContentType: mimeType,
    };

    try {
        console.log(`Uploading file to S3 bucket '${bucketName}' with key '${s3Key}'...`);
        const result = await s3.upload(params).promise();
        console.log('S3 Upload successful:', result.Location);
        return {
            location: result.Location,
            key: result.Key || s3Key,
        };
    } catch (error) {
        console.error('Error uploading file to S3:', error);
        throw error;
    }
};

module.exports = {
    uploadToS3,
};
