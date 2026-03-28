import dotenv from 'dotenv';

dotenv.config();

// This file is used by node-pg-migrate to read environment variables
export default {
  databaseUrl: `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
  migrationsTable: 'pgmigrations',
  dir: 'database/migrations',
  schema: 'public',
  checkOrder: true,
  ignorePattern: '\\..*',
  direction: 'up',
  count: 1,
};
