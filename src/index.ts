import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import { RuleEngine } from './rule-engine/RuleEngine';
import { sampleData } from './sampleData';

const app = express();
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

app.post('/api/rules', (req, res) => {
  const r = req.body;
  repo.add(r);
  res.json({ ok: true, rule: r });
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Backend listening on ${port}`));
