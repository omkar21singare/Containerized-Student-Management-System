import { Request, Response } from 'express';
import { checkDatabaseConnection } from '../../config/database.js';

const startTime = Date.now();

export async function getHealthStatus(_req: Request, res: Response): Promise<void> {
  const dbStatus = await checkDatabaseConnection();

  const responsePayload = {
    status: 'ok',
    message: 'Student Management API is running',
    version: '1.0.0',
    uptime: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString(),
    database: {
      connected: dbStatus.connected,
      message: dbStatus.message,
      host: dbStatus.host,
      database: dbStatus.database,
    },
  };

  res.status(200).json(responsePayload);
}
