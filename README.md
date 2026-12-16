# Точка — портал с админ-панелью

Локальный портал на NestJS, Prisma/SQLite, JWT и React/Vite.

## Запуск

В двух отдельных терминалах из корня проекта:

```powershell
cd backend
npm.cmd install
npm.cmd run prisma:push
npm.cmd run prisma:generate
npm.cmd run start:dev
```

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Откройте http://localhost:5173. SQLite-файл создается автоматически в `backend/prisma/dev.db`; при первом запуске API добавляет администратора.

**Данные для входа:** `admin@test.com` / `123456`.

Для локальной разработки API использует JWT-секрет по умолчанию. Перед развертыванием задайте переменную `JWT_SECRET` длинным случайным значением и смените пароль администратора.
