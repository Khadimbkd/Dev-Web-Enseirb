const logger = require('../utils/logger');

// 404 : route inconnue
function notFound(req, res) {
  res.status(404).json({ error: { message: 'Route introuvable', code: 'NOT_FOUND' } });
}

// Gestion centralisée des erreurs, réponses JSON homogènes
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  // Le détail reste dans les logs : la réponse ne contient jamais la cause d'une erreur 500
  if (status === 500) logger.error({ err, method: req.method, url: req.originalUrl }, 'Erreur serveur');
  res.status(status).json({
    error: {
      message: status === 500 ? 'Erreur serveur' : err.message,
      code: err.code || (status === 500 ? 'INTERNAL_ERROR' : 'ERROR'),
    },
  });
}

module.exports = { notFound, errorHandler };
