// Punto de entrada: arranca el servidor HTTP.
const { createApp } = require('./app');
const { port } = require('./config');

createApp().listen(port, '0.0.0.0', () => {
  console.log(`WuWa API escuchando en http://localhost:${port}/api`);
});
