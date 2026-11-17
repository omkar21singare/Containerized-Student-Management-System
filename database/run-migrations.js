const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment from backend/.env or root/.env
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const dbHost = process.env.DB_HOST || '127.0.0.1';
const dbPort = parseInt(process.env.DB_PORT || '3306', 10);
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD || '';
const dbName = process.env.DB_NAME || 'student_management';

async function run() {
  console.log(`Connecting to MySQL at ${dbHost}:${dbPort} as user ${dbUser}...`);
  
  // Step 1: Connect to server without specific database
  const connection = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    multipleStatements: true,
  });

  console.log('Connected to MySQL server.');

  // Step 2: Create database if not exists
  console.log(`Creating database \`${dbName}\` if not exists...`);
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  await connection.query(`USE \`${dbName}\`;`);

  // Step 3: Run schema migration
  const schemaPath = path.resolve(__dirname, 'migrations/001_initial_schema.sql');
  console.log(`Executing schema migration: ${schemaPath}`);
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await connection.query(schemaSql);
  console.log('Schema migration applied successfully.');

  // Step 4: Run seed data
  const seedPath = path.resolve(__dirname, 'seed/sample_data.sql');
  console.log(`Executing seed data: ${seedPath}`);
  const seedSql = fs.readFileSync(seedPath, 'utf8');
  await connection.query(seedSql);
  console.log('Sample seed data inserted successfully.');

  // Step 5: Verify all 11 tables
  const [tables] = await connection.query(`
    SELECT table_name, table_rows 
    FROM information_schema.tables 
    WHERE table_schema = ? 
    ORDER BY table_name;
  `, [dbName]);

  console.log('\n=== Database Tables in \`' + dbName + '\` ===');
  console.table(tables);

  // Step 6: Verify sample users
  const [users] = await connection.query('SELECT id, email, role, is_active FROM users;');
  console.log('\n=== Seeded Users ===');
  console.table(users);

  await connection.end();
  console.log('\nMigration and verification completed successfully!');
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
