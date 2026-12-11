// Verifica la cabecera "Authorization: Bearer <token>" y deja el usuario en req.user.
const jwt = require('jsonwebtoken');
const { ApiError } = require('../errors');

const requireAuth = ({ jwtSecret, store }) => (req, res, next) => {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Falta el token de acceso'));
  }
  try {
    const payload = jwt.verify(token, jwtSecret);
    const user = store.findById(payload.sub);
    if (!user) throw new Error('user gone');
    req.user = user;
    return next();
  } catch {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Token inválido o caducado'));
  }
};

module.exports = { requireAuth };
