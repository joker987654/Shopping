import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const FILE = path.join(DATA_DIR, 'password_resets.json');

export class PasswordResetRepository {
  constructor() {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, '[]');
  }

  load() {
    const raw = fs.readFileSync(FILE, 'utf-8');
    return JSON.parse(raw);
  }

  save(items: any[]) {
    fs.writeFileSync(FILE, JSON.stringify(items, null, 2));
  }

  add(tokenObj: any) {
    const items = this.load();
    items.push(tokenObj);
    this.save(items);
    return tokenObj;
  }

  findByToken(token: string) {
    const items = this.load();
    return items.find((t: any) => t.token === token);
  }

  remove(token: string) {
    const items = this.load().filter((t: any) => t.token !== token);
    this.save(items);
  }
}
