# Точка — портал с админ-панелью

Локальный портал на NestJS, Prisma/SQLite, JWT и React/Vite.

## Запуск

В двух отдельных терминалах из корня проекта. Перед запуском backend задайте уникальный секрет JWT (минимум 32 символа) и разрешённые origin:

```powershell
cd backend
 $env:JWT_SECRET = (node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")
 $env:CORS_ORIGINS = "http://localhost:5173"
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

Откройте http://localhost:5173. SQLite-файл создается автоматически в `backend/prisma/dev.db`.

Для первоначального создания администратора используйте отдельную CLI-команду; приложение не создаёт администратора автоматически. Выполните после генерации Prisma Client и миграции:

```powershell
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "уникальный-длинный-пароль"
npm.cmd run admin:create
Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

Пароль администратора должен быть не короче 12 и не длиннее 72 байт в UTF-8. Установите непредсказуемый пароль через менеджер секретов; CLI хранит только bcrypt-хеш. Повторный запуск с уже существующим email не меняет учётную запись.

Если база уже использовалась со старой версией приложения, замените пароль ранее созданного администратора:

```powershell
$env:ADMIN_EMAIL = "email-существующего-администратора@example.com"
$env:ADMIN_PASSWORD = "новый-уникальный-длинный-пароль"
npm.cmd run admin:reset
Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

JWT выдаётся на 8 часов в HttpOnly-cookie; frontend не сохраняет токен в `localStorage`. Для production укажите `JWT_SECRET` и список HTTPS-адресов frontend в `CORS_ORIGINS`, разделённых запятыми. Используйте HTTPS. Сессии с cookie допускают изменение данных только с разрешённого `Origin`. Запросы публикаций поддерживают `page` (по умолчанию 1) и `limit` (по умолчанию 10, максимум 100).

Публичной регистрации в проекте нет; пользователей/администраторов создаёт только контролируемая CLI-процедура.
