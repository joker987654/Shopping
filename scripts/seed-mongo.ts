import 'dotenv/config';
import { connectDB } from '../src/db/mongoose';
import { User } from '../src/models/User';
import { Product } from '../src/models/Product';

async function main() {
  await connectDB(process.env.MONGO_URL);
  console.log('Seeding MongoDB...');

  await User.updateOne({ username: 'alice' }, { $setOnInsert: { username: 'alice', password: 'password', name: 'Alice' } }, { upsert: true });

  const products = [
    { title: 'Wireless Mouse', description: 'Comfortable ergonomic mouse', priceCents: 2999, inventory: 50, tags: ['electronics'] },
    { title: 'Noise-cancelling Headphones', description: 'Over-ear, high fidelity', priceCents: 9999, inventory: 20, tags: ['electronics','audio'] },
    { title: 'Travel Backpack', description: 'Durable 20L backpack', priceCents: 5999, inventory: 100, tags: ['bags'] }
  ];

  for (const p of products) {
    await Product.updateOne({ title: p.title }, { $set: p }, { upsert: true });
  }

  console.log('Seeding complete.');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
