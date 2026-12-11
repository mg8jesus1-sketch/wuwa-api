// Construye la aplicación Express. Separado de server.js para poder probarla.
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { UserStore } = require('./store/userStore');
const { requireAuth } = require('./middleware/auth');
const { errorHandler, notFoundRoute } = require('./middleware/errorHandler');
const catalogRoutes = require('./routes/catalogRoutes');
const { authRouter } = require('./routes/authRoutes');
const { favoritesRouter } = require('./routes/favoriteRoutes');
const pkg = require('../package.json');

const createApp = (overrides = {}) => {
  const settings = { ...config, ...overrides };
  const store = overrides.store || new UserStore(settings.storageFile);
  const auth = requireAuth({ jwtSecret: settings.jwtSecret, store });

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok', version: pkg.version }));

  app.use('/api/auth', authRouter({ ...settings, store, requireAuth: auth }));
  app.use('/api/me/favorites', favoritesRouter({ store, requireAuth: auth }));
  app.use('/api/resonators', catalogRoutes.resonatorsRouter);
  app.use('/api/weapons', catalogRoutes.weaponsRouter);
  app.use('/api/echoes', catalogRoutes.echoesRouter);
  app.use('/api/attributes', catalogRoutes.attributesRouter);
  app.use('/api/sonatas', catalogRoutes.sonatasRouter);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
};

module.exports = { createApp };
