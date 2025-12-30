import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  const alice = await prisma.user.upsert({
    where: { username: 'alice' },
    update: {},
    create: { username: 'alice', password: 'password', name: 'Alice' }
  });

  const products = [
    { title: 'Wireless Mouse', description: 'Comfortable ergonomic mouse', priceCents: 2999, inventory: 50, tags: ['electronics'] },
    { title: 'Noise-cancelling Headphones', description: 'Over-ear, high fidelity', priceCents: 9999, inventory: 20, tags: ['electronics', 'audio'] },
    { title: 'Travel Backpack', description: 'Durable 20L backpack', priceCents: 5999, inventory: 100, tags: ['bags'] }
  ];

  for (const p of products) {
    await prisma.product.upsert({ where: { title: p.title }, update: {}, create: p as any });
  }

  console.log('Seeding complete.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
