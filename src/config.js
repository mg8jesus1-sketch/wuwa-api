// Configuración centralizada. Se lee de variables de entorno con valores por defecto.
const path = require('path');

const rootDir = path.join(__dirname, '..');

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'wuwa-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  storageFile: path.resolve(rootDir, process.env.STORAGE_FILE || 'storage/users.json'),
  dataDir: path.join(rootDir, 'data'),
};
