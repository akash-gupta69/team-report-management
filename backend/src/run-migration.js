const fs = require('fs');
const path = require('path');
const { pool } = require('./config/db');

const runMigration = async () => {
    try {
        console.log('=== RDS Database Schema Migration & Seeding ===');

        const schemaPath = path.join(__dirname, '../../database/schema.sql');
        const seedPath = path.join(__dirname, '../../database/seed.sql');

        console.log(`Reading schema from: ${schemaPath}`);
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log(`Reading seed from: ${seedPath}`);
        const seedSql = fs.readFileSync(seedPath, 'utf8');

        // 1. Run Schema
        console.log('Executing schema.sql queries...');
        await pool.query(schemaSql);
        console.log('Schema executed successfully.');

        // 2. Run Seed
        console.log('Executing seed.sql queries...');
        await pool.query(seedSql);
        console.log('Seed executed successfully.');

        // 3. Verify Tables
        console.log('Verifying table existence...');
        const verifyQuery = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public';
        `;
        const { rows } = await pool.query(verifyQuery);
        console.log('Tables found in RDS:');
        rows.forEach(row => console.log(` - ${row.table_name}`));

        console.log('Migration finished successfully!');
        process.exit(0);

    } catch (err) {
        console.error('Fatal migration failure:', err.message);
        process.exit(1);
    }
};

runMigration();
