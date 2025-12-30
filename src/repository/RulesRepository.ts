import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const RULES_FILE = path.join(DATA_DIR, 'rules.json');

export class RulesRepository {
  constructor() {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(RULES_FILE)) fs.writeFileSync(RULES_FILE, '[]');
  }

  load() {
    const raw = fs.readFileSync(RULES_FILE, 'utf-8');
    return JSON.parse(raw);
  }

  save(rules: any[]) {
    fs.writeFileSync(RULES_FILE, JSON.stringify(rules, null, 2));
  }

  add(rule: any) {
    const rules = this.load();
    rules.push(rule);
    this.save(rules);
    return rule;
  }
}
