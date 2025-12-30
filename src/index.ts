import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import { RuleEngine } from './rule-engine/RuleEngine';
import { sampleData } from './sampleData';

const app = express();
import helmet from 'helmet';
app.use(helmet());
app.use(cors());
app.use(bodyParser.json());

import { RulesRepository } from './repository/RulesRepository';

const engine = new RuleEngine();
const repo = new RulesRepository();

// expose the blackboard
import { Blackboard } from './blackboard/Blackboard';
import { DiscountCalculator } from './blackboard/sources/DiscountCalculator';
import { InventoryChecker } from './blackboard/sources/InventoryChecker';
import { PersonalizationEngine } from './blackboard/sources/PersonalizationEngine';
import { Product } from './models/Product';
import { Cart } from './models/Cart';
import { Order } from './models/Order';

app.get('/api/blackboard', (_req, res) => {
  const bb = new Blackboard({ user: sampleData.user, cart: sampleData.cart, products: sampleData.products, rules: sampleData.rules });
  res.json(bb.toJSON());
});

app.post('/api/run-ks', (req, res) => {
  const { user, cart, products } = req.body || { user: sampleData.user, cart: sampleData.cart, products: sampleData.products };
  const stored = repo.load();
  const rules = stored.length ? stored : sampleData.rules;
  const bb = new Blackboard({ user, cart, products, rules });

  const sources = [new DiscountCalculator(), new InventoryChecker(), new PersonalizationEngine()];
  const results: any = {};
  for (const s of sources) {
    results[s.name] = s.execute(bb);
  }
  res.json({ results });
});

app.post('/api/evaluate', (req, res) => {
  const { user, cart } = req.body || { user: sampleData.user, cart: sampleData.cart };
  // load persisted rules if any, otherwise fall back to sample
  const stored = repo.load();
  const rules = stored.length ? stored : sampleData.rules;
  const suggestions = engine.evaluate(rules, { user, cart, products: sampleData.products });
  res.json({ suggestions });
});

app.get('/api/rules', (_req, res) => {
  res.json({ rules: repo.load() });
});

// Product APIs
app.get('/api/products', async (_req, res) => {
  const docs = await Product.find({}).lean().exec();
  res.json({ products: docs.map(d => ({ id: d._id, title: d.title, description: d.description, priceCents: d.priceCents, inventory: d.inventory, tags: d.tags })) });
});

app.get('/api/products/:id', async (req, res) => {
  const p = await Product.findById(req.params.id).lean().exec();
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json({ product: { id: p._id, title: p.title, description: p.description, priceCents: p.priceCents, inventory: p.inventory, tags: p.tags } });
});

app.post('/api/products', async (req, res) => {
  const { title, description, priceCents, inventory = 0, tags = [] } = req.body || {};
  if (!title || typeof priceCents !== 'number') return res.status(400).json({ error: 'title and priceCents required' });
  const p = new Product({ title, description, priceCents, inventory, tags });
  await p.save();
  res.json({ ok: true, product: { id: p._id, title: p.title } });
});

// Cart APIs
app.post('/api/cart/add', async (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  if (!productId) return res.status(400).json({ error: 'productId required' });
  // for prototype, allow anonymous carts with provided userId or create temp cart
  const userId = req.body.userId || null;
  let cart;
  if (userId) {
    cart = await Cart.findOne({ userId }).exec();
    if (!cart) cart = new Cart({ userId, items: [] });
  } else {
    cart = new Cart({ userId: null, items: [] });
  }
  const existing = cart.items.find((it: any) => it.productId.toString() === productId.toString());
  if (existing) existing.quantity += quantity; else cart.items.push({ productId, quantity });
  await cart.save();
  res.json({ ok: true, cart });
});

app.get('/api/cart/:userId', async (req, res) => {
  const cart = await Cart.findOne({ userId: req.params.userId }).populate('items.productId').lean().exec();
  if (!cart) return res.json({ cart: { items: [] } });
  res.json({ cart });
});

// Checkout -> create Order
app.post('/api/checkout', async (req, res) => {
  const { userId } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId required' });
  const cart = await Cart.findOne({ userId }).exec();
  if (!cart || !cart.items.length) return res.status(400).json({ error: 'cart empty' });
  // calculate total and create order
  let total = 0;
  const items = [] as any[];
  for (const it of cart.items) {
    const p = await Product.findById(it.productId).exec();
    if (!p) return res.status(400).json({ error: 'product not found' });
    if (p.inventory < it.quantity) return res.status(400).json({ error: `insufficient inventory for ${p.title}` });
    total += p.priceCents * it.quantity;
    items.push({ productId: p._id, quantity: it.quantity, priceCents: p.priceCents });
  }
  const order = new Order({ userId, totalCents: total, status: 'paid', items });
  await order.save();
  // reduce inventory
  for (const it of cart.items) {
    await Product.updateOne({ _id: it.productId }, { $inc: { inventory: -it.quantity } }).exec();
  }
  // clear cart
  cart.items = [];
  await cart.save();
  res.json({ ok: true, orderId: order._id });
});

app.post('/api/rules', (req, res) => {
  const r = req.body;
  repo.add(r);
  res.json({ ok: true, rule: r });
});

// simple login endpoint: POST /api/login { username, password }
import { MongoUsersRepository as UsersRepository } from './repository/MongoUsersRepository';
import { signToken, verifyToken } from './auth/Auth';
import { connectDB } from './db/mongoose';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';

// rate limiter config for login route
const loginLimiter = rateLimit({ windowMs: 60 * 1000, max: 6, standardHeaders: true, legacyHeaders: false });

app.post('/api/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  const ur = new UsersRepository();
  const user = await ur.findByUsername(username);
  if (!user) return res.status(401).json({ error: 'invalid credentials' });
  const ok = bcrypt.compareSync(password || '', user.password || '');
  if (!ok) return res.status(401).json({ error: 'invalid credentials' });
  const token = signToken({ id: user.id, username: user.username });
  res.json({ token, user: { id: user.id, username: user.username, name: user.name, tags: user.tags } });
});

// Optionally protect the HTTP /api/run-ks with Bearer token
app.post('/api/run-ks', async (req, res) => {
  // check Authorization header
  const auth = req.headers.authorization;
  let user: any = null;
  if (auth && auth.startsWith('Bearer ')) {
    const token = auth.slice('Bearer '.length);
    const r = verifyToken(token);
    if (r.ok && (r as any).payload) {
      const ur = new UsersRepository();
      user = await ur.findById((r as any).payload.id);
    }
  }

  const { cart, products } = req.body || { cart: sampleData.cart, products: sampleData.products };
  const stored = repo.load();
  const rules = stored.length ? stored : sampleData.rules;
  const bb = new Blackboard({ user: user || sampleData.user, cart, products, rules });

  const sources = [new DiscountCalculator(), new InventoryChecker(), new PersonalizationEngine()];
  const results: any = {};
  for (const s of sources) {
    results[s.name] = s.execute(bb);
  }
  res.json({ results });
});

// account endpoints: register, me, request-password-reset, reset-password
import { PasswordResetRepository } from './repository/PasswordResetRepository';
import crypto from 'crypto';

const prRepo = new PasswordResetRepository();

app.post('/api/register', async (req, res) => {
  const { username, password, name } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });
  const ur = new UsersRepository();
  if (await ur.findByUsername(username)) return res.status(400).json({ error: 'username exists' });
  const u = await ur.create({ username, password, name });
  res.json({ ok: true, user: { id: u.id, username: u.username, name: u.name } });
});

app.get('/api/me', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'unauthenticated' });
  const token = auth.slice('Bearer '.length);
  const r = verifyToken(token);
  if (!r.ok) return res.status(401).json({ error: 'invalid token' });
  const ur = new UsersRepository();
  const user = await ur.findById((r as any).payload.id);
  if (!user) return res.status(404).json({ error: 'not found' });
  res.json({ user: { id: user.id, username: user.username, name: user.name, tags: user.tags } });
});

app.post('/api/request-password-reset', async (req, res) => {
  const { username } = req.body || {};
  if (!username) return res.status(400).json({ error: 'username required' });
  const ur = new UsersRepository();
  const user = await ur.findByUsername(username);
  if (!user) return res.status(404).json({ error: 'user not found' });
  // create token and expiry
  const token = crypto.randomBytes(24).toString('hex');
  const expiresAt = Date.now() + 1000 * 60 * 60; // 1h
  prRepo.add({ token, userId: user.id, expiresAt });
  // In production -> send email. For prototype, we return token (and log it)
  console.log(`Password reset token for ${username}: ${token}`);
  res.json({ ok: true, token, message: 'In production this token would be emailed to the user.' });
});

app.post('/api/reset-password', async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (!token || !newPassword) return res.status(400).json({ error: 'token and newPassword required' });
  const t = prRepo.findByToken(token);
  if (!t || t.expiresAt < Date.now()) return res.status(400).json({ error: 'invalid or expired token' });
  const ur = new UsersRepository();
  const bcrypt = require('bcryptjs');
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(newPassword, salt);
  const ok = await ur.updatePassword(t.userId, hash);
  if (!ok) return res.status(500).json({ error: 'failed to update password' });
  prRepo.remove(token);
  res.json({ ok: true });
});

// authenticated change password
app.post('/api/change-password', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'unauthenticated' });
  const token = auth.slice('Bearer '.length);
  const r = verifyToken(token);
  if (!r.ok) return res.status(401).json({ error: 'invalid token' });
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'currentPassword and newPassword required' });
  const ur = new UsersRepository();
  const user = await ur.findById((r as any).payload.id);
  const bcrypt = require('bcryptjs');
  if (!user) return res.status(404).json({ error: 'not found' });
  if (!bcrypt.compareSync(currentPassword, user.password)) return res.status(401).json({ error: 'invalid current password' });
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(newPassword, salt);
  await ur.updatePassword(user.id, hash);
  res.json({ ok: true });
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

import http from 'http';
import { Server as IOServer } from 'socket.io';

const port = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new IOServer(server, { cors: { origin: '*' } });

// socket auth middleware: expect token in socket.handshake.auth.token
io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!token) return next(); // allow anonymous sockets but they won't have user room
  const { verifyToken } = require('./auth/Auth');
  const r = verifyToken(token);
  if (!r.ok) return next();
  // attach user id to socket data and join a per-user room
  // payload should include user id
  const payload: any = r.payload;
  if (payload && payload.id) {
    socket.data.user = { id: payload.id, username: payload.username };
    socket.join(`user:${payload.id}`);
  }
  next();
});

io.on('connection', (socket) => {
  console.log('Socket connected', socket.id, socket.data && socket.data.user ? socket.data.user.id : 'anon');

  socket.on('run-ks', async (payload: any) => {
    // if socket is authenticated, run for that user; otherwise run for provided payload
    let user = payload && payload.user ? payload.user : null;
    if (socket.data && socket.data.user) {
      const ur = new UsersRepository();
      const u = await ur.findById(socket.data.user.id);
      if (u) user = u;
    }

    const { cart, products } = payload || { cart: sampleData.cart, products: sampleData.products };
    const stored = repo.load();
    const rules = stored.length ? stored : sampleData.rules;
    const bb = new Blackboard({ user: user || sampleData.user, cart, products, rules });

    const sources = [new DiscountCalculator(), new InventoryChecker(), new PersonalizationEngine()];
    const results: any = {};
    for (const s of sources) {
      results[s.name] = s.execute(bb);
    }

    // send results back only to that user's room if available
    if (socket.data && socket.data.user) {
      io.to(`user:${socket.data.user.id}`).emit('ks:results', { results });
    } else {
      // anonymous: emit back only to requester
      socket.emit('ks:results', { results });
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected', socket.id);
  });
});

// connect to DB then start server
connectDB().then(() => {
  server.listen(port, () => console.log(`Backend listening on ${port}`));
}).catch((e) => {
  console.error('DB connection failed', e);
  process.exit(1);
});
