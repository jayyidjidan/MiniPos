import pino from 'pino';
import { config } from './config.js';

export const logger = pino({
  level: config.logLevel,
  base: { service: 'api' },
  timestamp: pino.stdTimeFunctions.isoTime,
  serializers: {
    err: pino.stdSerializers.err,
  },
  redact: {
    paths: [
      'password',
      'password_hash',
      'token',
      'jwt',
      'authorization',
      'secret',
      '*.password',
      '*.password_hash',
      '*.token',
      '*.jwt',
      '*.authorization',
      '*.secret',
      'headers.authorization',
      'req.headers.authorization',
    ],
    remove: true,
  },
});
