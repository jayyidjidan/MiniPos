import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { service: 'payment' },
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
