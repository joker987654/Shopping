// Simple in-memory user store for prototype
// Passwords are stored hashed; this repository will hash any plaintext sample passwords on init.
import bcrypt from 'bcryptjs';

export const users: any[] = [
  { id: 'u1', username: 'alice', password: 'password', name: 'Alice', tags: ['student'] }
];

// ensure sample passwords are hashed at startup (idempotent)
(function hashSamplePasswords() {
  for (const u of users) {
    if (!u.password.startsWith('$2')) {
      const salt = bcrypt.genSaltSync(10);
      u.password = bcrypt.hashSync(u.password, salt);
    }
  }
})();

export class UsersRepository {
  findByUsername(username: string) {
    return users.find(u => u.username === username);
  }

  findById(id: string) {
    return users.find(u => u.id === id);
  }

  // helpers for creating users (with hashing)
  create({ username, password, name, tags = [] }: any) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);
    const u = { id: `u${Date.now()}`, username, password: hash, name, tags };
    users.push(u);
    return u;
  }

  updatePassword(userId: string, newHash: string) {
    const u = this.findById(userId);
    if (!u) return false;
    u.password = newHash;
    return true;
  }
}

