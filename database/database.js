const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const logger = require('../utils/logger');

// Database file path
const dbPath = path.join(__dirname, '../data/user_management.db');

// Create database connection
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    logger.error('Error opening database:', err.message);
  } else {
    logger.info('Connected to SQLite database');
  }
});

// Initialize database with tables and sample data
async function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Create managers table
      db.run(`
        CREATE TABLE IF NOT EXISTS managers (
          manager_id TEXT PRIMARY KEY,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          logger.error('Error creating managers table:', err.message);
          reject(err);
        } else {
          logger.info('Managers table created or already exists');
        }
      });

      // Create users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          user_id TEXT PRIMARY KEY,
          full_name TEXT NOT NULL,
          mob_num TEXT NOT NULL UNIQUE,
          pan_num TEXT NOT NULL UNIQUE,
          manager_id TEXT,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (manager_id) REFERENCES managers (manager_id)
        )
      `, (err) => {
        if (err) {
          logger.error('Error creating users table:', err.message);
          reject(err);
        } else {
          logger.info('Users table created or already exists');
        }
      });

      // Insert sample managers data
      const sampleManagers = [
        { manager_id: '550e8400-e29b-41d4-a716-446655440001', is_active: 1 },
        { manager_id: '550e8400-e29b-41d4-a716-446655440002', is_active: 1 },
        { manager_id: '550e8400-e29b-41d4-a716-446655440003', is_active: 1 },
        { manager_id: '550e8400-e29b-41d4-a716-446655440004', is_active: 0 }
      ];

      const insertManagerStmt = db.prepare(`
        INSERT OR IGNORE INTO managers (manager_id, is_active) 
        VALUES (?, ?)
      `);

      sampleManagers.forEach(manager => {
        insertManagerStmt.run(manager.manager_id, manager.is_active, (err) => {
          if (err) {
            logger.error('Error inserting sample manager:', err.message);
          }
        });
      });

      insertManagerStmt.finalize((err) => {
        if (err) {
          logger.error('Error finalizing manager insert:', err.message);
        } else {
          logger.info('Sample managers data inserted');
        }
      });

      // Create indexes for better performance
      db.run('CREATE INDEX IF NOT EXISTS idx_users_mob_num ON users(mob_num)', (err) => {
        if (err) {
          logger.error('Error creating mobile number index:', err.message);
        }
      });

      db.run('CREATE INDEX IF NOT EXISTS idx_users_manager_id ON users(manager_id)', (err) => {
        if (err) {
          logger.error('Error creating manager_id index:', err.message);
        }
      });

      db.run('CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active)', (err) => {
        if (err) {
          logger.error('Error creating is_active index:', err.message);
        }
      });

      // Wait for all operations to complete
      db.run('SELECT 1', (err) => {
        if (err) {
          logger.error('Error in database initialization:', err.message);
          reject(err);
        } else {
          logger.info('Database initialization completed successfully');
          resolve();
        }
      });
    });
  });
}

// Helper function to run queries with promises
function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        logger.error('Database query error:', err.message);
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

// Helper function to run single row queries
function runQuerySingle(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        logger.error('Database query error:', err.message);
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

// Helper function to run insert/update/delete operations
function runExecute(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) {
        logger.error('Database execute error:', err.message);
        reject(err);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
}

module.exports = {
  db,
  initializeDatabase,
  runQuery,
  runQuerySingle,
  runExecute
};
