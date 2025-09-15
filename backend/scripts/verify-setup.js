#!/usr/bin/env node

/**
 * DRISHTI Backend Setup Verification Script
 * This script verifies that all components are properly configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 DRISHTI Backend Setup Verification\n');

const requiredFiles = [
  'package.json',
  'tsconfig.json',
  '.env.example',
  'src/server.ts',
  'src/config/environment.ts',
  'src/config/postgresql.ts',
  'src/config/mongodb.ts',
  'src/config/redis.ts',
  'src/utils/logger.ts',
  'src/middleware/errorHandler.ts',
  'src/middleware/notFoundHandler.ts',
  'src/database/migrations/migrate.ts',
  'src/database/migrations/sql/20250109120000_initial_schema.sql',
  'src/database/seeds/seed.ts',
  'Dockerfile',
  'docker-compose.yml'
];

const requiredDirectories = [
  'src',
  'src/config',
  'src/utils',
  'src/middleware',
  'src/database',
  'src/database/migrations',
  'src/database/migrations/sql',
  'src/database/seeds',
  'src/tests'
];

let allGood = true;

// Check directories
console.log('📁 Checking directories...');
requiredDirectories.forEach(dir => {
  if (fs.existsSync(dir)) {
    console.log(`  ✅ ${dir}`);
  } else {
    console.log(`  ❌ ${dir} - MISSING`);
    allGood = false;
  }
});

console.log('\n📄 Checking files...');
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`  ✅ ${file}`);
  } else {
    console.log(`  ❌ ${file} - MISSING`);
    allGood = false;
  }
});

// Check package.json dependencies
console.log('\n📦 Checking package.json...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  const requiredDeps = [
    'express', 'cors', 'helmet', 'morgan', 'dotenv',
    'pg', 'mongoose', 'redis', 'bcryptjs', 'jsonwebtoken',
    'multer', 'socket.io', 'bull', 'joi', 'winston'
  ];
  
  const requiredDevDeps = [
    'typescript', 'ts-node', 'ts-node-dev', 'jest', 'ts-jest',
    '@types/express', '@types/node', '@typescript-eslint/eslint-plugin'
  ];
  
  requiredDeps.forEach(dep => {
    if (packageJson.dependencies && packageJson.dependencies[dep]) {
      console.log(`  ✅ ${dep}`);
    } else {
      console.log(`  ❌ ${dep} - MISSING from dependencies`);
      allGood = false;
    }
  });
  
  requiredDevDeps.forEach(dep => {
    if (packageJson.devDependencies && packageJson.devDependencies[dep]) {
      console.log(`  ✅ ${dep} (dev)`);
    } else {
      console.log(`  ❌ ${dep} - MISSING from devDependencies`);
      allGood = false;
    }
  });
  
} catch (error) {
  console.log('  ❌ Error reading package.json:', error.message);
  allGood = false;
}

// Check TypeScript configuration
console.log('\n⚙️  Checking TypeScript configuration...');
try {
  const tsConfig = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
  
  if (tsConfig.compilerOptions && tsConfig.compilerOptions.paths) {
    console.log('  ✅ Path mapping configured');
  } else {
    console.log('  ❌ Path mapping not configured');
    allGood = false;
  }
  
  if (tsConfig.compilerOptions && tsConfig.compilerOptions.strict) {
    console.log('  ✅ Strict mode enabled');
  } else {
    console.log('  ❌ Strict mode not enabled');
    allGood = false;
  }
  
} catch (error) {
  console.log('  ❌ Error reading tsconfig.json:', error.message);
  allGood = false;
}

// Summary
console.log('\n' + '='.repeat(50));
if (allGood) {
  console.log('🎉 All checks passed! DRISHTI Backend setup is complete.');
  console.log('\nNext steps:');
  console.log('1. Copy .env.example to .env and configure your environment variables');
  console.log('2. Install dependencies: npm install');
  console.log('3. Set up your databases (PostgreSQL, MongoDB, Redis)');
  console.log('4. Run migrations: npm run migrate');
  console.log('5. Seed the database: npm run seed');
  console.log('6. Start development server: npm run dev');
  process.exit(0);
} else {
  console.log('❌ Some checks failed. Please review the missing components above.');
  process.exit(1);
}