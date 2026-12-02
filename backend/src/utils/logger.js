const pino = require('pino');

// Logger applicatif (morgan reste réservé aux logs HTTP).
// Silencieux pendant les tests ; niveau réglable avec LOG_LEVEL (info par défaut).
const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.VITEST ? 'silent' : 'info'),
});

module.exports = logger;
