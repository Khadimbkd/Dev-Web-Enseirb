const { httpError } = require('./httpError');

function validationError(zodError) {
  const message = zodError.issues
    .map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message))
    .join('; ');
  return httpError(400, 'VALIDATION_ERROR', message);
}

module.exports = { validationError };
