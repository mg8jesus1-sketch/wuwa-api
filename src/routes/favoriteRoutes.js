// Favoritos del usuario autenticado. Se guardan los id de resonadores y
// la respuesta devuelve los resonadores completos.
const express = require('express');
const catalog = require('../data/catalog');
const { notFound } = require('../errors');

const favoritesRouter = ({ store, requireAuth }) => {
  const router = express.Router();
  router.use(requireAuth);

  const expand = (ids) => {
    const results = ids.map((id) => catalog.findById(catalog.resonators, id)).filter(Boolean);
    return { count: results.length, results };
  };

  router.get('/', (req, res) => res.json(expand(req.user.favorites)));

  router.put('/:resonatorId', (req, res, next) => {
    const resonator = catalog.findById(catalog.resonators, req.params.resonatorId);
    if (!resonator) return next(notFound('Resonador'));
    return res.json(expand(store.addFavorite(req.user.id, resonator.id)));
  });

  router.delete('/:resonatorId', (req, res) => {
    const id = String(req.params.resonatorId).toLowerCase();
    res.json(expand(store.removeFavorite(req.user.id, id)));
  });

  return router;
};

module.exports = { favoritesRouter };
