import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
  console.log('Seeding database...');

  const techCount = await prisma.intensityTechnique.count();
  if (techCount === 0) {
    await prisma.intensityTechnique.createMany({
      data: [
        { name: 'Two Drop Set', isDefault: true },
        { name: 'Two Rest-pause', isDefault: true },
        { name: 'LLps (Extend set)', isDefault: true },
        { name: 'Failure', isDefault: true },
        { name: 'Myorep', isDefault: false },
        { name: 'Cluster Set', isDefault: false },
        { name: 'Eccentric', isDefault: false },
        { name: 'BFR', isDefault: false },
      ],
    });
    console.log('Default techniques created');
  } else {
    console.log('Techniques already seeded');
  }

  await prisma.$disconnect();
  console.log('Seed complete!');
}

seed().catch(e => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});