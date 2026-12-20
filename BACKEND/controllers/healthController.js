import mongoose from 'mongoose';

const MONGOOSE_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Health-check handler returning server and MongoDB status.
 */
export const getHealthStatus = (_req, res) => {
  const dbState = MONGOOSE_STATES[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    status: 'ok',
    service: 'FlatMate API',
    environment: process.env.NODE_ENV || 'development',
    database: dbState,
    timestamp: new Date().toISOString(),
  });
};
