const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

async function resetAdminPassword() {
  if (!email || !password) {
    throw new Error('Задайте ADMIN_EMAIL и ADMIN_PASSWORD для смены пароля администратора.');
  }
  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (passwordBytes < 12 || passwordBytes > 72) {
    throw new Error('ADMIN_PASSWORD должен содержать от 12 до 72 байт UTF-8.');
  }

  const admin = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  if (!admin || admin.role !== Role.ADMIN) {
    throw new Error('Администратор с таким email не найден; данные не изменены.');
  }

  await prisma.user.update({
    where: { id: admin.id },
    data: { passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Пароль администратора ${email} обновлён.`);
}

resetAdminPassword()
  .catch((error) => {
    console.error('Не удалось изменить пароль администратора:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
