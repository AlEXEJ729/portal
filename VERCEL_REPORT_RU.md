# Отчёт проверки School Portal и Vercel

Дата проверки: 21 декабря 2026 г.

## Резюме

Репозиторий `AlEXEJ729/portal`, ветка `master`, синхронизирован с GitHub. Последний commit с исправлением production API URL — `da9fbd31c50bd9c5b7379fbe3e611c54f7125aff` (`fix: resolve portal errors and update production`). GitHub подтвердил успешный push. Статус Vercel для этого commit и последующего commit с отчётом: `success`, `Deployment has completed`.

Локальная сборка прошла. Первоначально сообщённый домен (`https://portal-our-team.vercel.app`) отвечает `404 DEPLOYMENT_NOT_FOUND`. Позже сообщённый Vercel deployment URL `https://portal-i2ydp1dtw-alexej.vercel.app/` перенаправляет на Vercel login/SSO. Это подтверждает защиту deployment-аутентификацией, но не позволяет проверить сам интерфейс. Пользователь сообщил, что публичного backend API пока нет. Поэтому успешный статус сборки не подтверждает работоспособность публичного сайта/API.

## Подтверждённые ошибки

1. **Production frontend мог обращаться к `localhost:3000`.** Если `VITE_API_URL` не был задан в Vercel, сборка frontend использовала адрес localhost в браузере посетителя, а не адрес production backend.
2. **Указанный production URL недоступен.** `https://portal-our-team.vercel.app/` возвращает Vercel `404 DEPLOYMENT_NOT_FOUND`.
3. **Production backend API ещё не опубликован.** Пользователь подтвердил отсутствие публичного API origin. Поэтому запросы публикаций и авторизация в production работать не могут, пока backend не будет развёрнут и доступен по HTTPS.
4. **В исходном коде нет конфигурации PostgreSQL.** `backend/prisma/schema.prisma` задаёт SQLite (`file:./dev.db`); папки с Prisma migrations нет. Пользователь сообщил, что ожидается PostgreSQL, но production PostgreSQL не подтверждён исходным кодом.
5. **Публичная регистрация и личный кабинет отсутствуют в проекте.** Приложение предоставляет публичные публикации и вход администратора. Их не добавляли, сохраняя выбранный admin-only режим и текущую архитектуру.

## Исправление

- `frontend/src/App.tsx`: production больше не подставляет `http://localhost:3000`, если `VITE_API_URL` отсутствует. В таком случае UI показывает явную ошибку конфигурации. В production отклоняется незашифрованный HTTP API origin; localhost сохранён для разработки. Все API-вызовы используют общий проверяющий helper.
- В том же файле сообщение ошибки публикаций больше не добавляет вводящую в заблуждение фразу о запуске сервера при любой ошибке.
- Backend, Prisma schema, база данных и пользовательские данные не изменялись. Миграции и операции над БД не запускались.

## Проверки

| Проверка | Результат |
|---|---|
| Локальная актуальность ветки `master` до работы | Совпадала с GitHub commit `7721185` |
| GitHub push commit `da9fbd3` | Успешен; `origin/master` совпадает с локальным `HEAD` |
| Frontend `npm ci --ignore-scripts --no-audit` | Успешно |
| Frontend `npm run build` (`tsc -b` + Vite) | Успешно |
| Backend `npm ci --ignore-scripts --no-audit` | Успешно |
| `prisma generate` | Успешно |
| Backend `npm run build` | Успешно |
| Frontend `npm audit --audit-level=low` | 0 уязвимостей |
| Backend `npm audit --audit-level=low` | 7 advisories в транзитивных зависимостях инструментов: 4 High, 3 Moderate. Исправление требует major upgrade Prisma/Nest CLI; вслепую не выполнялось |
| Browser: login page и переход без сессии на `/admin` | Страница входа отображается; `/admin` перенаправляет на вход |
| Browser: отправка формы без production `VITE_API_URL` | Показано явное сообщение конфигурации; запрос к localhost не выполнялся |
| Browser: мобильная ширина 375 px | Документ 360 px; горизонтального переполнения не обнаружено |
| Первоначальный production URL | Неуспешен: `404 DEPLOYMENT_NOT_FOUND` |
| Предоставленный Deployment URL | Перенаправляет на Vercel login/SSO; интерфейс недоступен без авторизации |
| Production backend API | По сообщению пользователя, ещё не развёрнут |
| Auth, admin API и публикации в production | Не проверены, поскольку API origin недоступен |
| База данных / PostgreSQL credentials / миграции | Не проверялись и не изменялись; секреты не запрашивались |

Предыдущая проверка API на временной локальной SQLite-БД подтвердила вход администратора и пользователя, HttpOnly cookie, защиту admin API, обработку неверного входа, rate limiting, logout и пагинацию. Эта проверка не заменяет тестирование production backend.

## GitHub и Vercel

- Репозиторий: `https://github.com/AlEXEJ729/portal`.
- Ветка: `master`.
- Кодовый commit: `da9fbd31c50bd9c5b7379fbe3e611c54f7125aff`.
- Push: успешен; GitHub `master` указывает на этот commit.
- Vercel status check для кодового commit: `success` / `Deployment has completed`; [ссылка на deployment в Vercel](https://vercel.com/alexej/portal/2PyNPAfTMaEcqc8CxgT1nisChzRj).
- Первоначальный пользовательский домен `https://portal-our-team.vercel.app/` возвращает 404. Deployment URL `https://portal-i2ydp1dtw-alexej.vercel.app/` требует Vercel login/SSO; production domain из настроек проекта не подтверждён.
- Настройки Vercel (связанный repository, production branch, Root Directory, команды сборки, список env var names, домены и runtime logs) не удалось посмотреть: Dashboard перенаправляет к GitHub sign-in. Vercel connector в сессии недоступен.
- По структуре репозитория backend размещается отдельно от frontend; Vercel deployment status подтверждает завершение deployment, но не раскрывает здесь Root Directory, build settings или environment variables.

## Оставшиеся действия

1. Владелец должен войти в Vercel Dashboard и проверить, что проект `portal` связан с `AlEXEJ729/portal`, production branch — `master`, а последний Production deployment соответствует commit `da9fbd3`.
2. Уточнить production domain в Vercel → Project → Settings → Domains и проверить/настроить его alias. Предоставленный deployment URL сейчас требует Vercel login/SSO.
3. Развернуть backend отдельно от Vercel frontend и задать production `VITE_API_URL` на его публичный HTTPS origin. Согласовать точный frontend origin в backend `CORS_ORIGINS`. Не отправлять значения секретов в переписку.
4. Уточнить и согласовать фактического database provider. В опубликованной Prisma schema сейчас SQLite, а PostgreSQL требует отдельного безопасного изменения схемы/конфигурации и плана переноса данных. Не менять provider и не запускать миграции до резервной копии и подтверждения production-схемы.
5. После появления рабочего API origin и доступного публичного production domain повторно проверить login, cookie/CORS, публикации, admin API, browser console и runtime logs.
6. Планово обновить Prisma CLI и Nest CLI в отдельной совместимой работе, затем повторить npm audit.
