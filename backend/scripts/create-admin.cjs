const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

async function createAdmin() {
  if (!email || !password) {
    throw new Error('Задайте ADMIN_EMAIL и ADMIN_PASSWORD для создания администратора.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL должен содержать корректный email.');
  }
  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (passwordBytes < 12 || passwordBytes > 72) {
    throw new Error('ADMIN_PASSWORD должен содержать от 12 до 72 байт UTF-8.');
  }
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    throw new Error('Пользователь с таким email уже существует; аккаунт не изменён.');
  }

  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: Role.ADMIN,
    },
    select: { id: true },
  });
  console.log(`Администратор ${email} создан.`);
}

createAdmin()
  .catch((error) => {
    console.error('Не удалось создать администратора:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
