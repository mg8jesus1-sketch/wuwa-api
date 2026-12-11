// Error HTTP con código legible por la app (p. ej. "NOT_FOUND", "INVALID_CREDENTIALS").
class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const notFound = (what) => new ApiError(404, 'NOT_FOUND', `${what} no encontrado`);
const badRequest = (message) => new ApiError(400, 'VALIDATION_ERROR', message);

module.exports = { ApiError, notFound, badRequest };
