import bcrypt from '../../backend/node_modules/bcrypt/bcrypt.js';
import pool from '../../backend/src/config/database.js';
import dotenv from '../../backend/node_modules/dotenv/lib/main.js';

dotenv.config({ path: '../../backend/.env' });

/**
 * Seed Script: Insert initial organization and admin user
 * 
 * This script will:
 * 1. Create the default organization
 * 2. Create the initial admin user
 * 
 * Admin credentials (from .env):
 * Email: ADMIN_EMAIL (default: admin@membertracker.com)
 * Password: ADMIN_PASSWORD (default: Admin@123)
 */

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@membertracker.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';
const ADMIN_NAME = process.env.ADMIN_NAME || 'System Administrator';
const ORG_NAME = process.env.ORG_NAME || 'Default Organization';

async function seed() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    console.log('🌱 Starting database seeding...\n');
    
    // Step 1: Check if organization exists
    const orgCheck = await client.query('SELECT id FROM organizations LIMIT 1');
    
    let orgId;
    if (orgCheck.rows.length > 0) {
      orgId = orgCheck.rows[0].id;
      console.log(`✓ Organization already exists (ID: ${orgId})`);
    } else {
      // Create default organization
      const orgResult = await client.query(
        'INSERT INTO organizations (name) VALUES ($1) RETURNING id',
        [ORG_NAME]
      );
      orgId = orgResult.rows[0].id;
      console.log(`✓ Created organization: "${ORG_NAME}" (ID: ${orgId})`);
    }
    
    // Step 2: Check if admin user exists
    const adminCheck = await client.query(
      'SELECT id, email FROM users WHERE email = $1',
      [ADMIN_EMAIL]
    );
    
    if (adminCheck.rows.length > 0) {
      console.log(`✓ Admin user already exists: ${adminCheck.rows[0].email}`);
      console.log('  ⚠️  Skipping admin user creation');
    } else {
      // Hash password
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, saltRounds);
      
      // Create admin user
      const adminResult = await client.query(
        `INSERT INTO users (email, password_hash, full_name, role, org_id, org_emp_id, phone)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, email, full_name, role`,
        [ADMIN_EMAIL, passwordHash, ADMIN_NAME, 'Admin', orgId, 'ADMIN001', null]
      );
      
      const admin = adminResult.rows[0];
      console.log(`✓ Created admin user:`);
      console.log(`  - Email: ${admin.email}`);
      console.log(`  - Name: ${admin.full_name}`);
      console.log(`  - Role: ${admin.role}`);
      console.log(`  - Org Emp ID: ADMIN001`);
      console.log(`  - Password: ${ADMIN_PASSWORD}`);
    }
    
    await client.query('COMMIT');
    
    console.log('\n🎉 Database seeding completed successfully!\n');
    console.log('📋 Summary:');
    console.log(`   Organization: ${ORG_NAME}`);
    console.log(`   Admin Email: ${ADMIN_EMAIL}`);
    console.log(`   Admin Password: ${ADMIN_PASSWORD}`);
    console.log('\n⚠️  Make sure to change the admin password after first login!\n');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run seed
seed()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
