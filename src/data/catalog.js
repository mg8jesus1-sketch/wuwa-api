// Carga los JSON de /data una sola vez, añade un "id" estable (slug) a cada elemento
// y ofrece búsqueda y filtros. Es la única fuente de datos del juego.
const fs = require('fs');
const path = require('path');
const { dataDir } = require('../config');

const slugify = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const load = (file, key) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'))[key] || [];

const withId = (item) => ({ id: slugify(item.name), ...item });

const resonators = load('characters.json', 'characters').map((c) =>
  withId({
    name: c.name,
    attribute: c.attribute,
    weapon: c.weapon,
    rarity: c.rarity,
    class: c.class,
    birthday: c.birthday,
    quote: c.quote,
    description: c.description,
    imageUrl: c.imageUrl,
    skills: c.skills || [],
    version: c.version,
  }),
);

const weapons = load('weapons.json', 'weapons').map((w) =>
  withId({
    name: w.name,
    type: w.type,
    rarity: w.rarity,
    description: w.description,
    imageUrl: w.imageUrl || w.image,
    stats: w.stats,
    availability: w.availability,
    signatureResonator: w.signatureResonator || null,
    version: w.version,
  }),
);

const echoes = load('echoes.json', 'echoes').map((e) =>
  withId({
    name: e.name,
    type: e.type,
    rarity: e.rarity,
    description: e.description,
    imageUrl: e.imageUrl || e.image,
    stats: e.stats,
    effects: e.effects,
    version: e.version,
  }),
);

const attributes = load('attributes.json', 'attributes').map(withId);
const sonatas = load('sonatas.json', 'sonatas').map(withId);

const eqi = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/**
 * Filtra una lista. `search` busca en el nombre; el resto de filtros compara
 * campos exactos sin distinguir mayúsculas. Los filtros vacíos se ignoran.
 */
const filterList = (list, { search, ...fields } = {}) =>
  list.filter((item) => {
    if (search && !item.name.toLowerCase().includes(String(search).toLowerCase())) return false;
    return Object.entries(fields).every(([field, value]) => {
      if (value === undefined || value === '') return true;
      return eqi(item[field], value);
    });
  });

const findById = (list, id) => list.find((item) => item.id === String(id).toLowerCase());

module.exports = { resonators, weapons, echoes, attributes, sonatas, filterList, findById, slugify };
