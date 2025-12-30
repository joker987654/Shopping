import express from 'express';
import bodyParser from 'body-parser';
import { UsersRepository } from './repository/UsersRepository';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { signToken, verifyToken } from './auth/Auth';
import { PasswordResetRepository } from './repository/PasswordResetRepository';
import crypto from 'crypto';

export default function createApp() {
  const app = express();
  app.use(bodyParser.json());
  const loginLimiter = rateLimit({ windowMs: 60 * 1000, max: 6, standardHeaders: true, legacyHeaders: false });
  app.post('/api/login', loginLimiter, (req, res) => {
    const { username, password } = req.body || {};
    const ur = new UsersRepository();
    const user = ur.findByUsername(username);
    if (!user) return res.status(401).json({ error: 'invalid credentials' });
    const ok = bcrypt.compareSync(password || '', user.password || '');
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });
    const token = signToken({ id: user.id, username: user.username });
    res.json({ token, user: { id: user.id, username: user.username, name: user.name, tags: user.tags } });
  });

  // include password reset endpoints for tests
  const prRepo = new PasswordResetRepository();

  app.post('/api/request-password-reset', (req, res) => {
    const { username } = req.body || {};
    if (!username) return res.status(400).json({ error: 'username required' });
    const ur = new UsersRepository();
    const user = ur.findByUsername(username);
    if (!user) return res.status(404).json({ error: 'user not found' });
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = Date.now() + 1000 * 60 * 60;
    prRepo.add({ token, userId: user.id, expiresAt });
    console.log(`Password reset token for ${username}: ${token}`);
    res.json({ ok: true, token });
  });

  app.post('/api/reset-password', (req, res) => {
    const { token, newPassword } = req.body || {};
    if (!token || !newPassword) return res.status(400).json({ error: 'token and newPassword required' });
    const t = prRepo.findByToken(token);
    if (!t || t.expiresAt < Date.now()) return res.status(400).json({ error: 'invalid or expired token' });
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(newPassword, salt);
    const ok = (new UsersRepository()).updatePassword(t.userId, hash);
    if (!ok) return res.status(500).json({ error: 'failed to update password' });
    prRepo.remove(token);
    res.json({ ok: true });
  });

  app.post('/api/change-password', (req, res) => {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'unauthenticated' });
    const token = auth.slice('Bearer '.length);
    const r = verifyToken(token);
    if (!r.ok) return res.status(401).json({ error: 'invalid token' });
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'currentPassword and newPassword required' });
    const ur = new UsersRepository();
    const user = ur.findById((r as any).payload.id);
    if (!user) return res.status(404).json({ error: 'not found' });
    if (!bcrypt.compareSync(currentPassword, user.password)) return res.status(401).json({ error: 'invalid current password' });
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(newPassword, salt);
    const ok = ur.updatePassword(user.id, hash);
    if (!ok) return res.status(500).json({ error: 'failed to update password' });
    res.json({ ok: true });
  });

  return app;
}
