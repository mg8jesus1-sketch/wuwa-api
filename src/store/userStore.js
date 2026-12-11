// Persistencia simple de usuarios y favoritos en un archivo JSON.
// Suficiente para un proyecto académico; para producción usar una base de datos.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class UserStore {
  constructor(file) {
    this.file = file;
    this.users = [];
    if (fs.existsSync(file)) {
      this.users = JSON.parse(fs.readFileSync(file, 'utf8')).users || [];
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ users: this.users }, null, 2));
    fs.renameSync(tmp, this.file);
  }

  findByEmail(email) {
    return this.users.find((u) => u.email === email.toLowerCase());
  }

  findByUsername(username) {
    return this.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  }

  findById(id) {
    return this.users.find((u) => u.id === id);
  }

  create({ username, email, passwordHash }) {
    const user = {
      id: crypto.randomUUID(),
      username,
      email: email.toLowerCase(),
      passwordHash,
      favorites: [],
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    this.save();
    return user;
  }

  addFavorite(userId, resonatorId) {
    const user = this.findById(userId);
    if (!user.favorites.includes(resonatorId)) {
      user.favorites.push(resonatorId);
      this.save();
    }
    return user.favorites;
  }

  removeFavorite(userId, resonatorId) {
    const user = this.findById(userId);
    user.favorites = user.favorites.filter((f) => f !== resonatorId);
    this.save();
    return user.favorites;
  }
}

/** Datos públicos del usuario: nunca se devuelve el hash de la contraseña. */
const toPublicUser = (u) => ({ id: u.id, username: u.username, email: u.email, createdAt: u.createdAt });

module.exports = { UserStore, toPublicUser };
