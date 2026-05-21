require('dotenv').config();
const AWS = require('aws-sdk');

AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'ap-south-1'
});

const ec2 = new AWS.EC2();

const run = async () => {
    try {
        console.log('=== RDS Security Group IP Authorizer (EC2 Direct) ===');

        // 1. Get current public IP
        console.log('Fetching public IP address...');
        const ipRes = await fetch('https://api.ipify.org?format=json');
        const ipData = await ipRes.json();
        const myIp = ipData.ip;
        console.log(`Your public IP is: ${myIp}`);

        // 2. Describe security groups
        console.log('Describing Security Groups...');
        const sgData = await ec2.describeSecurityGroups().promise();
        console.log(`Found ${sgData.SecurityGroups.length} security groups.`);

        // Find security groups that might belong to the DB or VPC
        // We will authorize the IP on ALL security groups to be absolutely sure the database allows connection!
        for (const sg of sgData.SecurityGroups) {
            console.log(`SG Name: ${sg.GroupName}, ID: ${sg.GroupId}`);
            try {
                console.log(`Authorizing inbound port 5432 for IP ${myIp}/32 on SG ${sg.GroupId}...`);
                await ec2.authorizeSecurityGroupIngress({
                    GroupId: sg.GroupId,
                    IpPermissions: [
                        {
                            IpProtocol: 'tcp',
                            FromPort: 5432,
                            ToPort: 5432,
                            IpRanges: [
                                {
                                    CidrIp: `${myIp}/32`,
                                    Description: 'Auto-authorized dev machine database access'
                                }
                            ]
                        }
                    ]
                }).promise();
                console.log(`Successfully authorized IP on ${sg.GroupId}`);
            } catch (sgErr) {
                if (sgErr.code === 'InvalidPermission.Duplicate') {
                    console.log(`IP already authorized on ${sg.GroupId}`);
                } else {
                    console.error(`Failed to authorize on ${sg.GroupId}:`, sgErr.message);
                }
            }
        }

        console.log('Security group IP authorization finished.');
        process.exit(0);

    } catch (err) {
        console.error('Direct Security Group authorization failed:', err.message);
        process.exit(1);
    }
};

run();
