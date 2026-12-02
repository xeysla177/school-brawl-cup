# Переезд SCHOOL BRAWL CUP на Cloudflare Workers

Ветка: `migrate/cloudflare`  
Базовая версия: `45c8e20` (production Netlify отстаёт, см. `docs/2.1-audit.md`)  
Цель: снять зависимость от лимита Netlify Credits, не менять Supabase и не трогать данные турнира.

Cloudflare теперь создаёт новые проекты через **Workers Builds**, а не через старые Pages Functions. Поэтому статика и API собраны в одном Worker: `worker.js` раздаёт `dist/` через `ASSETS` и обрабатывает `/api/*` через уже готовые обработчики из `functions/api/*`.

## Что уже сделано в ветке

- Добавлен `.gitignore` (`.env`, `.dev.vars`, `node_modules`, `dist`, `.netlify`, `.wrangler`).
- Добавлены API-обработчики в `functions/api/*`:
  - `/api/config`
  - `/api/status`
  - `/api/teams`
  - `/api/register`
  - `/api/admin`
  - `/api/tournament`
  - `/api/tournament-admin`
- Добавлен `worker.js` с маршрутизацией `/api/*` и раздачей статики.
- Общая логика вынесена в `shared/lib.js` и `shared/tournament.js`.
- `js/common.js` теперь использует `/api`; для Netlify добавлен rewrite `/api/* → /.netlify/functions/*`.
- Добавлены `_headers`, `wrangler.toml`, `wrangler` как dev-зависимость.
- Добавлен сборщик статики `scripts/build-cloudflare.mjs` → `dist/`.
- Добавлены локальные скрипты `build:cloudflare`, `dev:cloudflare`, `deploy:cloudflare`.
- Добавлены тесты паритета Cloudflare/Netlify и тесты API-обработчиков.

## Проверено локально

- `npm run check` — синтаксис Worker, функций и страниц: без ошибок.
- `npm test` — 37 тестов: без ошибок.
- `npm run build:cloudflare` — `dist/` собирается.
- Локальный `wrangler dev` поднимается, `/api/config` отдаёт 200, защищённые ручки — 401/405.
- Проверки с реальным `service_role` не выполнялись: ключа нет. Это первый тест на staging/Cloudflare.

## Что нужно сделать в Cloudflare

### 1. Создать Workers Builds-проект

Workers & Pages → Create → From Git repository → Connect GitHub → выбрать `xeysla177/school-brawl-cup`.

Настройки сборки:

| Поле | Значение |
|---|---|
| Project name | `school-brawl-cup` |
| Repository | `xeysla177/school-brawl-cup` |
| Production branch | `migrate/cloudflare` (временно, до проверки) |
| Build command | `npm run build:cloudflare` |
| Deploy command | `npx wrangler deploy` (по умолчанию) |
| Root directory | `/` (пусто) |
| Node version | 20 или 22 |
| Preview builds | лучше выключить для первого деплоя |

`wrangler.toml` уже содержит `main = "worker.js"`, `compatibility_flags = ["nodejs_compat"]`, `keep_vars = true` и `[assets] directory = "./dist" binding = "ASSETS"`. `keep_vars` нужен, чтобы деплой из Workers Builds не удалял переменные, добавленные в панели Cloudflare.

### 2. Добавить переменные окружения

Workers & Pages → проект → Settings → Variables and Secrets. Для **Production** отдельно:

`SUPABASE_URL` и `SUPABASE_ANON_KEY` хранятся в `wrangler.toml` в секции `[vars]` — это публичные значения, они и так отдаются браузеру через `/api/config`.

В панели Cloudflare остаются только секреты:

| Переменная | Где взять | Секрет |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API | **да** |
| `ADMIN_EMAIL` | email организатора | нет |

`SUPABASE_SERVICE_ROLE_KEY` нельзя добавлять в `wrangler.toml`, `[vars]`, репозиторий или `.dev.vars` в git.

### 3. Первый деплой

После пуша ветки Cloudflare соберёт проект и даст адрес:

```
https://school-brawl-cup.parxx-ak.workers.dev
```

Проверять только чтением: главная, участники, турнир, вход в админку, открытие сетки. **Результаты матчей не вносить.**

## Как переключиться

1. Доиграть турнир на Netlify (пока сайт отвечает).
2. Проверить Cloudflare-копию: страницы, `/api/config`, `/api/teams`, `/api/tournament`, вход организатора.
3. Убедиться, что Supabase тот же и данные читаются.
4. Разослать новую ссылку `*.workers.dev`.
5. В Netlify отключить auto-deploy (Deploys → Deploy settings → Stop builds), чтобы после сброса кредитов он не выложил новый код со старым API-путём.
6. Только после этого мержить `migrate/cloudflare` в `main` и менять production branch в Cloudflare на `main`.

## Откат

- Старый сайт Netlify не удаляем и не переименовываем.
- Если Cloudflare-версия сломалась — возвращаем старую ссылку.
- Код откатывается через `git revert` или переключение production branch на предыдущий коммит.
- Supabase не трогаем: схема и данные не меняются.

## Ограничения и риски

- Cloudflare Workers не имеют общего `process.env`: переменные приходят в `env`. Это уже учтено.
- Для антиспама используется `cf-connecting-ip`; при отсутствии — `unknown-client`.
- SHA-256 считается через Web Crypto, без `node:crypto`.
- `dist/` — только статика. `worker.js`, `functions/` и `shared/` собираются в Worker.
- Первый деплой — это **не 2.1**, а текущая версия сайта. Новые функции 2.1 добавляем после стабилизации хостинга.

## Команды локально

```powershell
npm install
npm run check
npm test
npm run build:cloudflare
npm run dev:cloudflare
```

Для `dev:cloudflare` нужен `.dev.vars` (шаблон — `.dev.vars.example`). В нём могут быть только локальные/тестовые значения.

## Что ещё нужно

1. Пуш ветки `migrate/cloudflare` в GitHub.
2. Отдельный Supabase-проект для записи (staging) — чтобы проверять регистрацию, результаты и финиш без production-данных.
3. Решение по `finish`: сейчас завершение турнира скрывает все команды (`is_public = false`). Это не относится к переезду, но входит в 2.1.
