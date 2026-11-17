import mysql from 'mysql2/promise';
import { config } from './env.js';

let pool: mysql.Pool | null = null;

export function getDatabasePool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.name,
      waitForConnections: true,
      connectionLimit: config.db.connectionLimit,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    });
  }
  return pool;
}

export interface DatabaseStatus {
  connected: boolean;
  message: string;
  host: string;
  database: string;
  timestamp: string;
}

export async function checkDatabaseConnection(): Promise<DatabaseStatus> {
  const status: DatabaseStatus = {
    connected: false,
    message: 'Database disconnected',
    host: config.db.host,
    database: config.db.name,
    timestamp: new Date().toISOString(),
  };

  try {
    const currentPool = getDatabasePool();
    const connection = await currentPool.getConnection();
    try {
      await connection.ping();
      status.connected = true;
      status.message = 'Database connected successfully';
    } finally {
      connection.release();
    }
  } catch (error: any) {
    status.connected = false;
    status.message = error?.message || 'Database connection error';
  }

  return status;
}

export async function closeDatabasePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
