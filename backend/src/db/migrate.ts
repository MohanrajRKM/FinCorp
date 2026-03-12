import { initDb } from './connection';
import { up, down } from './schema';

async function runMigrations() {
  try {
    const db = await initDb();
    
    console.log('Running database migrations...');
    await db.none(up);
    console.log('✓ Migration completed successfully');
    
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

async function rollback() {
  try {
    const db = await initDb();
    
    console.log('Rolling back database...');
    await db.none(down);
    console.log('✓ Rollback completed successfully');
    
    process.exit(0);
  } catch (error) {
    console.error('Rollback failed:', error);
    process.exit(1);
  }
}

const command = process.argv[2];
if (command === 'rollback' || command === 'down') {
  rollback();
} else {
  runMigrations();
}
