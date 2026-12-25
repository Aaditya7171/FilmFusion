#!/usr/bin/env node



const { initializeDatabase, pool } = require('./database/connection');

async function build() {
  console.log('🔄 Starting FilmFusion build process...');

  try {

    console.log('📊 Checking environment variables...');
    const requiredEnvVars = [
      'DATABASE_URL',
      'JWT_SECRET',
      'TMDB_API_KEY',
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET'
    ];

    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
      console.error('❌ Missing required environment variables:', missingVars);
      process.exit(1);
    }

    console.log('✅ All required environment variables are set');


    console.log('🔄 Initializing database schema...');
    await initializeDatabase();
    console.log('✅ Database schema initialized successfully');

    console.log('🎉 Build process completed successfully!');
    await pool.end();
    process.exit(0);

  } catch (error) {
    console.error('❌ Build process failed:', error.message);
    await pool.end().catch(() => {});
    process.exit(1);
  }
}


if (require.main === module) {
  build();
}

module.exports = { build };
