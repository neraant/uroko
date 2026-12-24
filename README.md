# Uroko

Всё для репетитора в одном месте: ученики, расписание, онлайн-уроки с доской, домашка и учёт оплат. На английском и русском.

- [SPEC.md](SPEC.md): критерии приёмки.
- [docs/plan](docs/plan/README.md): план разработки, архитектура, решения и прогресс.
- [AGENTS.md](AGENTS.md): правила для агентов и всех, кто пишет код.

Сейчас в репозитории основа приложения: вход по паролю и пример фичи `example`. Что уже готово, показывает `node scripts/plan.mjs`.

Технологии: Next.js 16, oRPC, zod, Better Auth, Drizzle, Postgres, Playwright, Turborepo.

## Запуск

Нужны Node 22.13+, pnpm 10 и Docker.

```bash
pnpm bootstrap # зависимости, .env.local, Postgres на порту 54329, миграции, тестовые данные
pnpm --filter @workspace/web exec playwright install chromium
pnpm dev # http://localhost:3000
```

Войти можно как `user@example.com` или `admin@example.com` с паролем `password123`. Этих пользователей создаёт `pnpm db:seed`, только в локальной базе.

Остальные команды описаны в [AGENTS.md](AGENTS.md#commands). Как работать без Docker, написано в разделе [«Среда исполнителя»](docs/plan/README.md#среда-исполнителя).

## Переменные окружения

`pnpm bootstrap` создаёт `.env.local` из [.env.example](.env.example) и сам генерирует секрет.

| Переменная                 | Нужна           | Значение                                                                   |
| -------------------------- | --------------- | -------------------------------------------------------------------------- |
| `DATABASE_URL`             | всегда          | Адрес Postgres. На Vercel адрес с пулом соединений                         |
| `BETTER_AUTH_SECRET`       | всегда          | Секрет для подписи сессий, не короче 32 символов: `openssl rand -hex 32`   |
| `BETTER_AUTH_URL`          | всегда          | Публичный адрес приложения                                                 |
| `DATABASE_URL_UNPOOLED`    | для деплоя      | Прямой адрес той же базы, для миграций                                     |
| `MIGRATE_ON_BUILD`         | по желанию      | `1` применяет миграции перед каждой сборкой на Vercel                      |
| `AUTH_RATE_LIMIT`          | только в тестах | `off` отключает ограничение попыток входа                                  |
| `TEST_DATABASE_URL`        | по желанию      | Сервер Postgres для тестов, если он не на порту 54329                      |
| `PLAYWRIGHT_CHROMIUM_PATH` | по желанию      | Путь к установленному Chromium, если Playwright не может использовать свой |

## Структура

```text
apps/web                 приложение Next.js: маршруты, интерфейс фич, e2e
packages/contract        схемы, контракты API и права, общие для клиента и сервера
packages/server          бизнес-логика по модулям: domain, application, infrastructure, transport
packages/database        схема Drizzle, миграции, клиенты базы
packages/design-system   UI-кит
docs/plan                план разработки
.claude                  навыки, агенты для ревью, хук проверки, права
```

## Проверки

- `pnpm check`: формат, линтер, knip, типы, тесты, забытые миграции. То же самое запускают CI и git-хук перед push.
- `pnpm e2e`: Playwright со своим сервером и своей базой.

CI запускает обе проверки в каждом PR и в `master`.

## Деплой

Деплоятся только ветки `staging` и `production`, в `apps/web/vercel.json` остальные отключены. Vercel пока не настроен. Когда придёт время:

1. Создать обе ветки от `master` и защитить их на GitHub.
2. Создать проект Vercel с корневой папкой `apps/web`, подключить репозиторий и назначить веткой production `production`. Ветка `staging` попадёт в окружение Preview.
3. Создать две отдельные базы Postgres, например два проекта Neon.
4. Задать `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` и при желании `MIGRATE_ON_BUILD` отдельно для Production и для Preview (ветка `staging`). Значения должны различаться: с общим секретом staging сможет подписывать cookie для production.

Чтобы выпустить версию, смержить `master` в `staging`, проверить и смержить `staging` в `production`.

Без `MIGRATE_ON_BUILD` перед деплоем нужно выполнить `pnpm db:migrate` с переменными нужного окружения. Команда напечатает, какую базу меняет. С `MIGRATE_ON_BUILD` неудачная миграция останавливает деплой, но если сборка упадёт после миграции, миграция останется применённой.

В обоих случаях прежняя версия должна работать с новой схемой: сначала добавлять, удалять в следующем релизе. Адреса production не хранить в `.env.local`. Личные данные из production не копировать в staging.
