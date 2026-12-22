import 'dotenv/config';

const required = ['DATABASE_URL', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(`Environment variable wajib belum diatur: ${missing.join(', ')}`);
}

export const config = {
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  paymentServiceUrl: (process.env.PAYMENT_SERVICE_URL || 'http://localhost:4000').replace(/\/$/, ''),
  paymentTimeoutMs: Number(process.env.PAYMENT_TIMEOUT_MS || 10000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  logLevel: process.env.LOG_LEVEL || 'info',
};
