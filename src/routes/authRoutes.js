// Registro, inicio de sesión y datos del usuario autenticado.
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ApiError, badRequest } = require('../errors');
const { toPublicUser } = require('../store/userStore');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const authRouter = ({ store, jwtSecret, jwtExpiresIn, requireAuth }) => {
  const router = express.Router();

  const issueToken = (user) => jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: jwtExpiresIn });
  const authResponse = (user) => ({ token: issueToken(user), user: toPublicUser(user) });

  router.post('/register', async (req, res, next) => {
    try {
      const username = String(req.body?.username || '').trim();
      const email = String(req.body?.email || '').trim();
      const password = String(req.body?.password || '');

      if (username.length < 3) throw badRequest('El nombre de usuario debe tener al menos 3 caracteres');
      if (!EMAIL_RE.test(email)) throw badRequest('El correo no es válido');
      if (password.length < 6) throw badRequest('La contraseña debe tener al menos 6 caracteres');
      if (store.findByEmail(email)) throw new ApiError(409, 'EMAIL_TAKEN', 'Ese correo ya está registrado');
      if (store.findByUsername(username)) throw new ApiError(409, 'USERNAME_TAKEN', 'Ese nombre de usuario ya existe');

      const passwordHash = await bcrypt.hash(password, 10);
      const user = store.create({ username, email, passwordHash });
      res.status(201).json(authResponse(user));
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const email = String(req.body?.email || '').trim();
      const password = String(req.body?.password || '');
      if (!email || !password) throw badRequest('Correo y contraseña son obligatorios');

      const user = store.findByEmail(email);
      const ok = user && (await bcrypt.compare(password, user.passwordHash));
      if (!ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos');
      res.json(authResponse(user));
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, (req, res) => res.json(toPublicUser(req.user)));

  return router;
};

module.exports = { authRouter };
