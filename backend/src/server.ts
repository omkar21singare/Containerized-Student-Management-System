import { createApp } from './app.js';
import { config } from './config/env.js';
import { closeDatabasePool } from './config/database.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`[SMS Backend] Server running in ${config.env} mode on port ${config.port}`);
  console.log(`[SMS Backend] Health endpoint: http://localhost:${config.port}/api/${config.apiVersion}/health`);
});

// Graceful shutdown handling for container termination
function gracefulShutdown(signal: string) {
  console.log(`[SMS Backend] Received ${signal}. Starting graceful shutdown...`);
  server.close(async () => {
    console.log('[SMS Backend] HTTP server closed.');
    try {
      await closeDatabasePool();
      console.log('[SMS Backend] Database connection pool closed.');
      process.exit(0);
    } catch (err) {
      console.error('[SMS Backend] Error closing database pool:', err);
      process.exit(1);
    }
  });

  // Force exit if not cleanly closed in 10s
  setTimeout(() => {
    console.error('[SMS Backend] Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default server;
