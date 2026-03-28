import pool from './src/config/database.js';
import dotenv from 'dotenv';

dotenv.config();

// Simple database connection test
const testConnection = async () => {
  console.log('Testing database connection...');
  console.log('Configuration:');
  console.log(`  Host: ${process.env.DB_HOST}`);
  console.log(`  Port: ${process.env.DB_PORT}`);
  console.log(`  Database: ${process.env.DB_NAME}`);
  console.log(`  User: ${process.env.DB_USER}`);
  console.log(`  Password: ${process.env.DB_PASSWORD ? '***' + process.env.DB_PASSWORD.slice(-3) : 'NOT SET'}`);
  console.log('');

  try {
    const client = await pool.connect();
    console.log('✅ Database connection successful!');
    
    // Test a simple query
    const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
    console.log('✅ Query test successful!');
    console.log(`   Current time: ${result.rows[0].current_time}`);
    console.log(`   PostgreSQL version: ${result.rows[0].pg_version.split(' ')[0]} ${result.rows[0].pg_version.split(' ')[1]}`);
    
    client.release();
    
    console.log('');
    console.log('🎉 All tests passed! Your database connection is working correctly.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database connection failed!');
    console.error(`   Error: ${error.message}`);
    console.log('');
    console.log('Troubleshooting tips:');
    console.log('  1. Verify PostgreSQL is running: sudo systemctl status postgresql');
    console.log('  2. Check database exists: psql -l | grep membertracker');
    console.log('  3. Verify user and password:');
    console.log(`     psql -U ${process.env.DB_USER} -d ${process.env.DB_NAME} -h ${process.env.DB_HOST}`);
    console.log('  4. Update DB_PASSWORD in .env file with correct password');
    process.exit(1);
  }
};

testConnection();
