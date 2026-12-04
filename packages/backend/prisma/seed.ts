// packages/backend/prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const staffEmail = 'staff@soilsista.example.com';
  let staff = await prisma.user.findUnique({ where: { email: staffEmail } });
  if (!staff) {
    staff = await prisma.user.create({
      data: {
        email: staffEmail,
        name: 'Soil Sista Staff',
        role: 'staff',
        passwordHash: await bcrypt.hash('Staff123!', 10),
      },
    });
    console.log('Created staff user:', staff.id);
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
