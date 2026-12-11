// Rutas de solo lectura para el catálogo del juego. Una función genera
// "GET /" (lista con filtros) y "GET /:id" (detalle) para cada colección.
const express = require('express');
const catalog = require('../data/catalog');
const { notFound } = require('../errors');

/**
 * @param {Array} list       colección del catálogo
 * @param {string} label     nombre para el mensaje 404
 * @param {string[]} filters parámetros de query aceptados además de "search"
 */
const collectionRouter = (list, label, filters) => {
  const router = express.Router();

  router.get('/', (req, res) => {
    const criteria = { search: req.query.search };
    filters.forEach((f) => {
      criteria[f] = req.query[f];
    });
    const results = catalog.filterList(list, criteria);
    res.json({ count: results.length, results });
  });

  router.get('/:id', (req, res, next) => {
    const item = catalog.findById(list, req.params.id);
    if (!item) return next(notFound(label));
    return res.json(item);
  });

  return router;
};

module.exports = {
  resonatorsRouter: collectionRouter(catalog.resonators, 'Resonador', ['attribute', 'weapon', 'rarity']),
  weaponsRouter: collectionRouter(catalog.weapons, 'Arma', ['type', 'rarity']),
  echoesRouter: collectionRouter(catalog.echoes, 'Eco', ['rarity']),
  attributesRouter: collectionRouter(catalog.attributes, 'Atributo', []),
  sonatasRouter: collectionRouter(catalog.sonatas, 'Sonata', ['rarity']),
};
