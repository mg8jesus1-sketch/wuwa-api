// Convierte cualquier error en una respuesta JSON uniforme:
// { "error": { "code": "NOT_FOUND", "message": "..." } }
const { ApiError } = require('../errors');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'El cuerpo no es JSON válido' } });
  }
  console.error(err);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
};

const notFoundRoute = (req, res) =>
  res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: `No existe ${req.method} ${req.path}` } });

module.exports = { errorHandler, notFoundRoute };
