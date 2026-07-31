# PROJECT SPEC — Showreel Production Hub

> Этот файл — единый источник правды по проекту. Прикладывать в начале каждой новой сессии/чата, чтобы не пересказывать контекст заново. Обновлять после каждого значимого архитектурного решения.

**Проект:** production management и call-sheet платформа для мультиязычного актёрского шоурила.
**Локация:** Алматы, Казахстан.
**Формат разработки:** 1 час в день, 14-дневный план, инкрементально.

---

## 1. Контекст проекта

- **Лид-актёр:** один и тот же человек во всех языковых версиях (постоянная роль).
- **Партнёры по сцене:** меняются в зависимости от языковой версии (Партнёр A — для английской версии, Партнёр B — для корейской и т.д.). Разные партнёры говорят на разных подмножествах языков.
- **Языки:** русский (RU), казахский (KZ), английский (EN), корейский (KR).
- **Ключевая задача:** "мультиязычная кастинг-матрица" — один и тот же сценарий, разные языковые версии, разные партнёры на каждую версию.
- **Локальная специфика, которую нужно учитывать всегда:**
  - Kaspi Gold — основной способ безналичных переводов, работает **по номеру телефона**, не по номеру карты.
  - 2GIS и Yandex Maps — основные навигационные приложения в Казахстане (не Google Maps).
  - Съёмки возможны в местах без стабильного интернета (горы, подвалы) → критична офлайн-работа PWA.
  - Ночные смены → обязателен тёмный режим интерфейса.

---

## 2. Технологический стек (жёсткие ограничения)

| Слой | Технология |
|---|---|
| Frontend + Backend | Next.js 16 (App Router), TypeScript — без отдельного Node.js сервера, вся бэкенд-логика через Route Handlers и Server Actions |
| Стилизация | Tailwind CSS + Shadcn UI |
| БД и Auth | Supabase (PostgreSQL), Row Level Security, Supabase Auth (email+пароль для админа) |
| State management | TanStack Query (React Query) |
| Уведомления в UI | Sonner (toast) |
| Офлайн / PWA | Service Workers + IndexedDB (через `idb`), `next-pwa` |
| Тема | Встроенный Dark Mode (критично для ночных смен) |
| Коммуникация с командой | Telegram Bot API через Route Handlers |
| PDF-экспорт | `@react-pdf/renderer` |
| Формы и валидация | `react-hook-form` + `zod` |
| Погода | Open-Meteo API (бесплатный, без ключа) |

> ⚠️ **Next.js 16 переименовал Middleware в Proxy** (функциональность идентична). В проекте используется файл `proxy.ts` с экспортируемой функцией `proxy()`, а не `middleware.ts`/`middleware()`. См. раздел 3 и раздел 5, пункт 16.

### Установочные команды

```bash
npx create-next-app@latest showreel-hub \
  --typescript --tailwind --app \
  --import-alias "@/*" --eslint

cd showreel-hub

npx shadcn@latest init
npx shadcn@latest add button card dialog input label badge \
  select textarea calendar popover tabs avatar \
  dropdown-menu separator sonner switch table skeleton

npm install @supabase/supabase-js @supabase/ssr
npm install @tanstack/react-query @tanstack/react-query-devtools
npm install lucide-react date-fns clsx tailwind-merge
npm install node-telegram-bot-api
npm install -D @types/node-telegram-bot-api
npm install next-pwa
npm install idb
npm install @react-pdf/renderer
npm install react-hook-form zod @hookform/resolvers
```

> ⚠️ **Важно:** флага `--src-dir` в команде создания проекта **нет**. Проект без папки `src/` — `app/`, `components/`, `lib/`, `types/`, `proxy.ts` лежат прямо в корне репозитория. `tsconfig.json` содержит `"paths": { "@/*": ["./*"] }` — алиас указывает на корень, не на `src/*`. Все пути в этом документе ниже — без префикса `src/`.

---

## 3. Структура папок (App Router, без `src/`)

```
video-production-app/
├── public/
│   ├── manifest.json          # 🔜 День 14 (PWA)
│   ├── icons/                 # 🔜 День 14
│   └── sw.js                  # 🔜 День 14
│
├── proxy.ts                         # ✅ готово — бывший middleware.ts (Next.js 16), лежит в корне
├── components.json
├── AGENTS.md / CLAUDE.md            # инструкции для AI-инструментов, вне охвата спеки
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   │
│   ├── (admin)/
│   │   ├── login/
│   │   │   ├── page.tsx             # ✅ готово
│   │   │   └── actions.ts           # ✅ готово
│   │   ├── scenes/
│   │   │   ├── page.tsx             # ✅ готово
│   │   │   ├── actions.ts           # ✅ готово
│   │   │   └── [sceneId]/page.tsx   # 🔜 (детальная страница сцены — не потребовалась, всё в SceneMatrixTable)
│   │   ├── storage/
│   │   │   ├── page.tsx             # ✅ готово
│   │   │   └── actions.ts           # ✅ готово
│   │   ├── team/
│   │   │   └── page.tsx             # ✅ готово (День 11) — Active Crew / Casting Pipeline сплит прямо на странице,
│   │   │                            #   отдельная app/(admin)/team/[memberId]/page.tsx НЕ создавалась: revoke/reset/
│   │   │                            #   kaspi-toggle реализованы инлайн в MemberCard, детальная страница не понадобилась
│   │   ├── budget/
│   │   │   ├── page.tsx             # ✅ готово
│   │   │   └── actions.ts           # ✅ готово
│   │   ├── tasks/
│   │   │   ├── page.tsx             # ✅ готово (День 9)
│   │   │   └── actions.ts           # ✅ готово (День 9)
│   │   ├── calendar/
│   │   │   ├── page.tsx             # ✅ готово (День 10)
│   │   │   └── actions.ts           # ✅ готово (День 10)
│   │   ├── callsheets/
│   │   │   ├── page.tsx             # ✅ готово (День 11) — список съёмочных дней из calendar_events
│   │   │   └── [sheetId]/page.tsx   # ✅ готово (День 11) — Server Component, рендерит CallSheetMobileView
│   │   └── layout.tsx
│   │
│   ├── (member)/
│   │   └── invite/
│   │       └── [token]/
│   │           ├── page.tsx           # ✅ готово — "Это вы?" (IdentityModal)
│   │           ├── profile/page.tsx   # ✅ готово — заполнение контактных данных (ProfileCompletionForm)
│   │           └── blocked/page.tsx   # ✅ готово — экран отказа в доступе
│   │
│   └── api/
│       ├── telegram/
│       │   ├── webhook/route.ts       # 🔜 День 13
│       │   └── notify/route.ts        # 🔜 День 13
│       ├── tokens/
│       │   ├── generate/route.ts       # ✅ готово
│       │   ├── verify/route.ts         # ✅ готово
│       │   ├── revoke/route.ts         # ✅ готово
│       │   ├── upload-avatar/route.ts  # ✅ готово
│       │   └── profile/route.ts        # ✅ готово
│       ├── team/
│       │   ├── list/route.ts           # ✅ готово — см. раздел 5, п.29 (найден и закрыт баг с отсутствием авторизации)
│       │   └── [id]/kaspi-enable/route.ts # ✅ готово (День 11)
│       ├── callsheets/
│       │   ├── [eventId]/route.ts      # ✅ готово (День 11) — JSON колл-шита по id, admin-сессия ИЛИ ?token=;
│       │   │                           #   НЕ было в исходном дереве, добавлено по ходу Дня 11 (см. раздел 9, открытый вопрос)
│       │   └── [id]/pdf/route.ts       # 🔜 День 12 — PDF-генерация через @react-pdf/renderer
│       ├── budget/
│       │   └── summary/route.ts        # 🔜 (возможно не понадобится — v_financial_summary читается напрямую через хук)
│       └── weather/
│           └── route.ts               # ✅ готово
│
├── components/
│   ├── providers.tsx                  # ✅ готово
│   ├── ui/                            # shadcn-компоненты
│   ├── scenes/
│   │   ├── SceneMatrixTable.tsx       # ✅ готово
│   │   └── LanguageBadge.tsx          # ✅ готово
│   ├── team/
│   │   ├── TeamRosterList.tsx         # ✅ готово (День 11) — НЕ было в исходном дереве; ключевой компонент:
│   │   │                              #   фильтр crew/candidate, поиск, рендерит список MemberCard
│   │   ├── MemberCard.tsx             # ✅ готово (День 11)
│   │   ├── StatusIndicator.tsx        # ✅ готово (День 11) — НЕ было в исходном дереве
│   │   ├── ClickToCall.tsx            # ✅ готово (День 11) — с фоллбэком на WhatsApp
│   │   ├── TeamSearchBar.tsx          # ✅ готово (День 11) — фильтрация на клиенте, без похода на бэкенд
│   │   ├── IdentityModal.tsx          # ✅ готово
│   │   └── ProfileCompletionForm.tsx  # ✅ готово (Kaspi-блок встроен сюда же)
│   ├── budget/
│   │   ├── AddExpenseForm.tsx         # ✅ готово
│   │   ├── ExpensesList.tsx           # ✅ готово
│   │   ├── PaymentMethodSplit.tsx     # ✅ готово (День 7-8) — файл существует в дереве проекта,
│   │   │                              #   содержимое НЕ проверялось в рамках этой сессии чата
│   │   └── SummaryCards.tsx           # ✅ готово (День 7-8) — аналогично, не проверялось в этой сессии
│   ├── tasks/
│   │   ├── SmartSortList.tsx          # ✅ готово (День 9) — не проверялось в этой сессии
│   │   └── ImpactEffortMatrix.tsx     # 🔜 — отдельно не создавался, отсутствует в дереве проекта;
│   │                                  #   возможно визуализация встроена прямо в SmartSortList.tsx — свериться
│   ├── calendar/
│   │   └── ShootingCalendar.tsx       # ✅ готово (День 10) — не проверялось в этой сессии
│   ├── callsheet/
│   │   ├── CallSheetMobileView.tsx    # ✅ готово (День 11) — проверен и доработан в этой сессии:
│   │   │                              #   добавлен проп token для режима участника (см. раздел 9)
│   │   └── MapDeepLinks.tsx           # ✅ готово (День 11)
│   ├── weather/
│   │   └── (пусто)
│   ├── WeatherWidget.tsx              # ✅ готово (лежит в components/, не components/weather/ — решено оставить как есть)
│   ├── storage/
│   │   ├── CameraProfileManager.tsx   # ✅ готово
│   │   ├── AudioProfileManager.tsx    # ✅ готово
│   │   ├── StorageCalculatorWidget.tsx # ✅ готово
│   │   ├── ShootingDayStorageForm.tsx # ✅ готово
│   │   └── ProjectStorageSummary.tsx  # ✅ готово
│   └── shared/
│       ├── OfflineIndicator.tsx       # 🔜 День 14
│       └── DarkModeToggle.tsx         # 🔜 День 14 (next-themes уже в package.json)
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                  # ✅ готово
│   │   ├── server.ts                  # ✅ готово
│   │   └── admin.ts                   # ✅ готово — общий service_role-клиент
│   ├── auth/
│   │   └── requireAdmin.ts            # ✅ готово — ВАЖНО: не было в дереве папок исходной спеки (только упоминалось
│   │                                  #   текстом в разделе 8/22), хотя реально существует и используется во всех
│   │                                  #   admin-only Route Handlers. Добавлено в дерево задним числом.
│   ├── telegram/
│   │   ├── sendMessage.ts             # 🔜 День 13
│   │   └── types.ts                   # 🔜 День 13
│   ├── tokens/
│   │   ├── generateSecureToken.ts     # ✅ готово
│   │   └── getMemberByToken.ts        # ✅ готово
│   ├── offline/
│   │   ├── db.ts                      # 🔜 День 14
│   │   └── syncQueue.ts               # 🔜 День 14
│   ├── pdf/
│   │   └── CallSheetDocument.tsx      # 🔜 День 12
│   ├── maps/
│   │   └── generateDeepLinks.ts       # ✅ готово (День 11) — форматы deep-линков 2GIS/Yandex не зафиксированы
│   │                                  #   стабильным контрактом, сверить с актуальной документацией при регрессии
│   ├── budget/
│   │   └── summarizeBudget.ts         # ✅ готово (День 7-8) — НЕ было в исходном дереве, не проверялось в этой сессии
│   ├── weather.ts                     # ✅ готово
│   ├── storage/
│   │   └── calculateStorage.ts        # ✅ готово
│   ├── hooks/
│   │   ├── useWeather.ts              # ✅ готово
│   │   ├── useSceneMatrix.ts          # ✅ готово
│   │   ├── useTeamMembersLite.ts      # ✅ готово — узкий хук для выбора партнёра в сцене (НЕ путать с useTeamRoster.ts)
│   │   ├── useLanguages.ts            # ✅ готово
│   │   ├── useCameraProfiles.ts       # ✅ готово
│   │   ├── useAudioProfiles.ts        # ✅ готово
│   │   ├── useShootingDaysLite.ts     # ✅ готово
│   │   ├── useShootingDayStorageConfigs.ts # ✅ готово
│   │   ├── useExpenses.ts             # ✅ готово
│   │   ├── useBudget.ts               # ✅ готово (День 7-8) — не проверялось в этой сессии
│   │   ├── useKaspiPayouts.ts         # ✅ готово (День 7-8) — НЕ было в исходном дереве; судя по названию —
│   │   │                              #   список "кому перевести через Kaspi" (см. раздел 4.7, важное уточнение)
│   │   ├── useSmartSortTasks.ts       # ✅ готово (День 9)
│   │   ├── useCalendarEvents.ts       # ✅ готово (День 10) — проверен в этой сессии
│   │   ├── useTeamRoster.ts           # ✅ готово (День 11) — ЗАМЕНИЛ запланированный useTeamMembers.ts;
│   │   │                              #   содержит и сам хук, и интерфейс TeamRosterMember (types/team.ts отдельно
│   │   │                              #   НЕ создавался — тип живёт прямо в хуке)
│   │   └── useOfflineSync.ts          # 🔜 День 14
│   └── utils.ts                       # ✅ готово
│
├── types/
│   ├── database.types.ts              # 🔜 (генерируется из Supabase CLI при необходимости)
│   ├── scene.ts                       # ✅ готово
│   ├── storage.ts                     # ✅ готово
│   ├── calendar.ts                    # ✅ готово (День 10) — проверен в этой сессии
│   └── budget.ts                      # ✅ готово (День 7-8) — не проверялось в этой сессии
│   # types/team.ts из исходного плана НЕ создавался — см. useTeamRoster.ts выше
│
├── supabase/
│   └── migrations/
│       ├── 000_reset_and_rebuild.sql      # ✅ накатано
│       ├── 003_weather_snapshot_fix.sql   # ✅ накатано
│       ├── 004_configurable_languages.sql # ✅ накатано
│       ├── 005_storage_calculator.sql     # ✅ накатано
│       ├── 006_expenses_currency.sql      # ✅ накатано
│       ├── 007_avatars_bucket.sql         # ✅ накатано
│       └── 008_expenses_team_member_link.sql # ⚠️ по данным памяти чата накатано, но НЕ проверялось
│                                             #   в этой сессии — содержимое и назначение свериться
│                                             #   при следующей правке бюджета/команды
│
├── .env.local.example                 # ✅ готово
├── next.config.ts
├── tailwind.config.ts
└── .env.local
```

> ⚠️ **Про нумерацию миграций:** файлы `001_init_schema.sql` и `002_add_weather_fields.sql` устарели и не используются — заменены `000_reset_and_rebuild.sql`. Если ещё лежат в проекте — можно удалить.

> ⚠️ **Открытый вопрос по `supabase/migrations/`:** в `find`-выводе из терминала (начало сессии Дня 11) эта папка не отобразилась вовсе, хотя по памяти чата миграции накатаны до 008 включительно. Возможно, `find -maxdepth 4` её просто не захватил — стоит перепроверить `ls supabase/migrations/` отдельно, чтобы не гадать по памяти.

> 📌 **Примечание по хукам:** все React Query хуки живут в `lib/hooks/`, не в отдельной корневой `hooks/`.

> 📌 **Примечание по `WeatherWidget.tsx`:** решено оставить плоско в `components/`, не переносить в `components/weather/` — вопрос из раздела 9 предыдущей версии спеки закрыт.

---

## 4. Полная схема базы данных (актуальная, накопительно)

### 4.1 `admin_users` + `is_admin()` — основа RLS для всей админ-части

```sql
create table admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create or replace function is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from admin_users where user_id = auth.uid()
  );
$$;
```

Каждая admin-таблица в этой схеме защищена RLS-политикой вида `using (is_admin()) with check (is_admin())`. Без записи в `admin_users` залогиненный через Supabase Auth пользователь **не имеет доступа ни к одной таблице**, даже если аутентификация прошла успешно (см. раздел 5, пункт 18).

### 4.2 `team_members` — ядро системы

```sql
create table team_members (
  id uuid primary key default gen_random_uuid(),

  full_name text not null,
  role text not null,
  membership_type text not null check (membership_type in ('crew', 'candidate')),
  status text not null default 'pending' check (status in ('confirmed', 'pending', 'blocked')), -- 🟢🟡🔴

  secure_token uuid not null default gen_random_uuid(),

  full_name_confirmed text,
  avatar_url text,
  phone text,
  whatsapp_link text,
  telegram_username text,
  telegram_chat_id text,
  email text,
  profile_completed_at timestamptz,

  kaspi_enabled boolean not null default false,
  kaspi_phone text,
  kaspi_display_name text,
  kaspi_is_own boolean default true,
  kaspi_owner_relation text,

  created_at timestamptz not null default now()
);
```

**Важные architectural notes по этой таблице:**
- Одна таблица и для активной команды, и для воронки кастинга — разделение через `membership_type`.
- `secure_token` живёт прямо в записи (не отдельная таблица токенов).
- `telegram_chat_id` (служебный, для отправки сообщений ботом) и `telegram_username` (публичный) — разные поля.
- **Kaspi — по номеру телефона, НЕ по номеру карты.**
- `kaspi_display_name` — то, что участник видит в приложении Kaspi при вводе своего номера, вносит вручную для сверки админом.
- `kaspi_is_own = false` — номер родственника/друга (`kaspi_owner_relation`).
- `kaspi_enabled` по умолчанию `false` — блок Kaspi физически не рендерится, пока админ явно не включит для конкретного человека.

### 4.3 `access_logs` — лог верификации личности

```sql
create table access_logs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references team_members(id) on delete cascade,
  action text not null check (action in ('confirmed', 'denied')),
  created_at timestamptz not null default now()
);
```

### 4.4 Мультиязычная сцена-матрица

```sql
create table scenes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  location_note text,
  order_index int not null
);

create table scene_language_versions (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references scenes(id) on delete cascade,
  language text not null references languages(code),
  text_content text,
  partner_id uuid references team_members(id),
  unique(scene_id, language)
);
```

#### 4.4.1 `languages` — конфигурируемый список языков проекта

```sql
create table languages (
  code        text primary key,
  label       text not null,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

insert into languages (code, label, sort_order) values
  ('RU', 'Русский', 1),
  ('KZ', 'Қазақша', 2),
  ('EN', 'English', 3),
  ('KR', '한국어', 4);
```

Языки — данные, а не тип: `useLanguages()` читает список из таблицы, `SceneMatrixTable` строит колонки динамически, `LanguageBadge` генерирует цвет по хэшу кода. Миграция: `004_configurable_languages.sql`.

### 4.5 Задачи и Smart Sort

```sql
create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  impact int not null check (impact between 1 and 5),
  effort_hours numeric not null,
  deadline date,
  status text not null default 'open' check (status in ('open', 'in_progress', 'done'))
);

create view v_tasks_smart_sort as
select
  *,
  impact * ln(1 + effort_hours) as priority_score,
  (impact >= 4 and deadline is not null and deadline <= current_date + interval '3 days' and status = 'open') as is_critical_bottleneck
from tasks
order by priority_score desc;
```

### 4.6 Календарь и локации (+ погода)

```sql
create table calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date not null,
  event_type text not null check (event_type in ('shooting_day', 'milestone', 'task_deadline')),
  language text references languages(code),
  partner_id uuid references team_members(id),

  lat numeric,
  lon numeric,
  location_name text
);

create table weather_snapshots (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references calendar_events(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  fetched_at timestamptz not null default now(),
  unique(event_id)
);
```

`weather_snapshots` — кэш последнего прогноза, для офлайн-показа. Стратегия инвалидации: будущие даты — live-запрос с revalidate 30 минут; прошедшие — сразу кэш как архив.

### 4.7 Финансовый хаб

```sql
create table expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  planned_amount numeric not null default 0,
  actual_amount numeric not null default 0,
  payment_method text not null check (payment_method in ('kaspi', 'cash', 'card_foreign')),
  currency text not null default 'KZT' check (currency in ('KZT', 'USD')),
  paid_at date,
  note text
);

create view v_financial_summary as
select
  payment_method,
  currency,
  sum(planned_amount) as total_planned,
  sum(actual_amount) as total_actual
from expenses
group by payment_method, currency;
```

**Важное уточнение по выплатам участникам через Kaspi:** список "кому перевести" в `SummaryCards.tsx` / `useKaspiPayouts.ts` должен фильтроваться строго по `kaspi_enabled = true and kaspi_phone is not null`.

> ⚠️ **Открытый вопрос:** миграция `008_expenses_team_member_link.sql` (по памяти чата) предполагает какую-то связь `expenses` ↔ `team_members` — вероятно, для выплат гонораров через `useKaspiPayouts.ts`. Точная структура этой миграции не проверялась в текущей сессии, добавить сюда при следующем ревью бюджетного модуля.

### 4.8 RLS — принятая модель

- Полный CRUD для админа — через `is_admin()`.
- Доступ участников по `invite/[token]` — не через RLS, вся логика в Route Handlers на `service_role`.
- **Team Hub (`/team`) — "все видят всех"** через `/api/team/list` — **но с обязательной авторизацией на входе** (см. раздел 5, п.29): либо сессия админа (`requireAdmin()`), либо валидный `?token=` подтверждённого участника. Открытость касается состава данных внутри команды, а не самого эндпоинта.
- Kaspi-данные — тоже видны всем подтверждённым участникам через тот же `/api/team/list`, спрятаны за разворачиваемый блок в UI (не влияет на логику доступа).
- **Scene Matrix (`/scenes`) — только для админа**, через `lib/supabase/client.ts`/`server.ts` под сессией продюсера.

### 4.9 Storage (Supabase)

```sql
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;
```

Public read, write только через `service_role`. Миграция: `007_avatars_bucket.sql`.

### 4.10 Расчёт объёма хранения отснятого материала

```sql
alter table expenses
  add constraint expenses_payment_method_check
  check (payment_method in ('kaspi', 'cash', 'card_foreign'));

create table camera_recording_profiles (
  id uuid primary key default gen_random_uuid(),
  camera_model text not null,
  resolution text not null,
  fps int not null,
  codec text not null,
  bitrate_mbps numeric not null,
  notes text,
  created_at timestamptz not null default now()
);

create table audio_recording_profiles (
  id uuid primary key default gen_random_uuid(),
  recorder_model text not null,
  mic_model text,
  bitrate_mbps numeric not null,
  notes text,
  created_at timestamptz not null default now()
);

create table shooting_day_storage_configs (
  id uuid primary key default gen_random_uuid(),
  calendar_event_id uuid not null references calendar_events(id) on delete cascade,
  camera_profile_id uuid not null references camera_recording_profiles(id),
  avg_take_duration_sec numeric not null,
  expected_take_count int not null default 5,
  audio_enabled boolean not null default false,
  audio_profile_id uuid references audio_recording_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(calendar_event_id)
);
```

**Логика расчёта:** `размер (ГБ) = битрейт(Мбит/с) × секунды / 8000`. **Резервирование:** `уникальный_объём × 3`. **Интеграция с бюджетом:** `createCloudStorageExpense()` пишет в `expenses` (`card_foreign`). Миграция: `005_storage_calculator.sql`.

---

## 5. Ключевые архитектурные решения (сводка, чтобы не забыть)

1. **Мультиязычная матрица** — `scene_language_versions` с `unique(scene_id, language)`.
2. **Токены не в отдельной таблице** — `secure_token` прямо в `team_members`.
3. **Identity-flow ("Это вы?")** логируется в `access_logs`, не одним полем.
4. **Smart Sort — VIEW**: `impact * ln(1 + effort_hours)` + `is_critical_bottleneck`.
5. **Kaspi = номер телефона, НЕ номер карты.**
6. **Kaspi может быть чужим номером** — `kaspi_is_own` / `kaspi_owner_relation`.
7. **Kaspi-блок по умолчанию не существует** для участника (`kaspi_enabled = false`).
8. **Контакты собирает сам участник**, не админ.
9. **Обязательные поля профиля:** телефон, email. Опциональные: WhatsApp, Telegram, аватар, Kaspi.
10. **Группа в Telegram/WhatsApp — только канал уведомлений**, не хранилище контактов.
11. **`telegram_chat_id` ≠ `telegram_username`.**
12. **Team Hub — "все видят всех"**, реализовано через `service_role`-роут, а не per-role RLS. См. п.29 — доступ к самому роуту тем не менее требует авторизации.
13. **Погода** — Open-Meteo, координаты из `calendar_events`, `weather_snapshots` — кэш для офлайна.
14. **PDF колл-шита** берёт погоду из `weather_snapshots`, не live-запрос.
15. **Click-to-call с фоллбэком** на WhatsApp, либо честное "Контакт не заполнен".
16. **Проект без `src/`, Next.js 16 → `proxy.ts`** вместо `middleware.ts`.
17. **Два разных Supabase-клиента**: `service_role` для процедурной логики (revoke/reset/verify/team-list/callsheets), сессионные клиенты для ролевого CRUD.
18. **Admin-логин — email+пароль**, дополнительная проверка `admin_users` после `signInWithPassword`.
19. **`proxy.ts` защищает только `(admin)`-сегмент**, не подменяет RLS.
20. **`weather_snapshots` хранит `payload jsonb`**, не плоские колонки.
21. **`lib/supabase/admin.ts` — общий `service_role`-клиент.**
22. **`lib/auth/requireAdmin.ts` — обязательный guard для admin-only Route Handlers**, т.к. `proxy.ts` не матчит `/api/*`.
23. **Список языков — данные (`languages`), не тип/enum/CHECK.**
24. **Расчёт хранения: битрейт в Мбит/с, профили — пустые по умолчанию.** Резервирование `×3` единым множителем.
25. **`expenses.currency` — обязательный**, `v_financial_summary` группирует и по нему.
26. **GET `/api/tokens/verify` отдаёт только ФИО/аватар/роль**, не полные данные.
27. **Гард на `/invite/[token]/profile` — через `access_logs`**, не через `team_members.status`.
28. **`/api/tokens/profile` перепроверяет `kaspi_enabled` на сервере**, не доверяя клиенту.
29. **`/api/team/list` — обязательная авторизация на входе (найденный и закрытый баг, День 11).** Изначальная версия роута отдавала весь состав команды (включая Kaspi-реквизиты, телефоны) без единой проверки — при известном URL данные были доступны кому угодно. "Все видят всех" (п.12) относится к прозрачности состава данных *внутри* команды, а не к отсутствию авторизации на эндпоинте. Исправлено: два легитимных пути — сессия админа (`requireAdmin()`) или `?token=` подтверждённого участника (`getMemberByToken` + `status === 'confirmed'`). Тот же паттерн применён в новом `/api/callsheets/[eventId]`.

---

## 6. Flow сбора контактных данных участника (детально)

```
[Админ создаёт запись team_members: full_name, role, membership_type]
        ↓
[Админ отправляет invite-ссылку /invite/[token] вручную или через Telegram]
        ↓
[Участник открывает ссылку]
        ↓
[Модалка IdentityModal: показывает Avatar (если уже есть), Full Name, Role, Project Name]
        ↓
   "Это вы?"
        ├── [Нет] → access blocked, token revoked, красный алерт админу в Telegram,
        │           экран-фоллбек blocked/page.tsx
        │           (админ может нажать "Reset & Regenerate Link" → статус назад в 🟡 pending)
        │
        └── [Да] → access_logs: action='confirmed'
                 ↓
            [ProfileCompletionForm.tsx]
              - Аватар (upload → Storage bucket "avatars")
              - Телефон * (обязательно)
              - Email * (обязательно)
              - WhatsApp (опционально)
              - Telegram username (опционально)
              - [Kaspi-блок — рендерится ТОЛЬКО если kaspi_enabled = true]
                 - переключатель: "Это мой номер" / "Номер другого человека"
                 - kaspi_phone
                 - kaspi_display_name
                 - kaspi_owner_relation (если "номер другого человека")
                 ↓
            [Сохранение → profile_completed_at = now(), status = 'confirmed' 🟢]
                 ↓
            [Telegram-уведомление админу: "Мария подтвердила профиль"]
```

**Если админ позже включает `kaspi_enabled = true`** для уже подтверждённого участника — участник заходит по той же invite-ссылке, видит новую секцию, плюс триггерится Telegram-уведомление (реализация — День 13).

---

## 7. Admin Control Panel — обязанности админа в `/team`

- Доступ требует логина через `/login`.
- Просмотр: Active Crew vs Casting Pipeline (сплит по `membership_type`) — ✅ реализовано на `app/(admin)/team/page.tsx` двумя секциями `TeamRosterList`.
- Статусы: 🟢 Confirmed / 🟡 Link Sent (Pending) / 🔴 Access Blocked — ✅ `StatusIndicator.tsx`.
- Действия:
  - **Revoke access** — ✅ `/api/tokens/revoke`.
  - **Reset & Regenerate Link** — ✅ `/api/tokens/generate`.
  - **Swap partner** — реализовано в `scenes/actions.ts` (`assignPartner`), не в `/team`.
  - **Включить Kaspi для участника** — ✅ тумблер в `MemberCard.tsx` → `/api/team/[id]/kaspi-enable` (День 11).

---

## 8. Обновлённый 14-дневный план (актуальная версия)

### ✅ Уже сделано

- **Дни 1-2 (пересобраны):** `000_reset_and_rebuild.sql` — вся схема раздела 4.
- **Погодный модуль:** `/api/weather`, `lib/weather.ts`, `useWeather.ts`, `WeatherWidget.tsx`, `003_weather_snapshot_fix.sql`.
- **День 3:** `lib/supabase/client.ts`/`server.ts`, `types/scene.ts`, `useSceneMatrix.ts`, `scenes/actions.ts`.
- **День 3.5:** `proxy.ts`, `/login` (email+пароль + `admin_users`).
- **День 4:** `LanguageBadge.tsx`, `SceneMatrixTable.tsx`, `useTeamMembersLite.ts`, `scenes/page.tsx`.
- **День 5:** `lib/supabase/admin.ts`, `lib/auth/requireAdmin.ts`, `generateSecureToken.ts`, `/api/tokens/{verify,revoke,generate}`.
- **Языки как данные:** `004_configurable_languages.sql`, `languages` таблица, `useLanguages.ts`.
- **Storage-калькулятор (`/storage`):** `005_storage_calculator.sql`, все компоненты и хуки раздела 4.10.
- **Budget минимальный:** `006_expenses_currency.sql`, `budget/actions.ts`, `useExpenses.ts`, `AddExpenseForm.tsx`/`ExpensesList.tsx`.
- **День 6 (+ 6.5, Kaspi):** `007_avatars_bucket.sql`, `getMemberByToken.ts`, `/api/tokens/{upload-avatar,profile}`, `IdentityModal.tsx`, `ProfileCompletionForm.tsx`, три страницы `(member)/invite/[token]/*`.
- **Дни 7-8 (Budget Hub, полная версия):** `PaymentMethodSplit.tsx`, `SummaryCards.tsx`, `useBudget.ts`, `useKaspiPayouts.ts`, `lib/budget/summarizeBudget.ts`. *Файлы существуют по факту в дереве проекта; детальное содержимое не проверялось в текущей сессии чата — свериться при следующей правке.*
- **День 9 (Smart Sort задач):** `tasks/page.tsx` + `actions.ts`, `SmartSortList.tsx`, `useSmartSortTasks.ts`. *Не проверялось детально в этой сессии.*
- **День 10 (Календарь):** `calendar/page.tsx` + `actions.ts`, `ShootingCalendar.tsx`, `useCalendarEvents.ts`, `types/calendar.ts`. *Проверено в этой сессии (типы и хук).*
- **День 11 (Team Hub + Call Sheet, полностью закрыт в этой сессии):**
  - Team: `StatusIndicator.tsx`, `ClickToCall.tsx`, `TeamSearchBar.tsx` (были referenced, но отсутствовали — досозданы), `TeamRosterList.tsx`, `MemberCard.tsx`, `team/page.tsx`, `useTeamRoster.ts`, `/api/team/list` (+ исправлен баг с авторизацией, см. раздел 5 п.29), `/api/team/[id]/kaspi-enable`.
  - Call Sheet: `MapDeepLinks.tsx` (досоздан), `CallSheetMobileView.tsx` (доработан — добавлен `token` для режима участника), `generateDeepLinks.ts`, `app/(admin)/callsheets/{page.tsx,[sheetId]/page.tsx}`, `/api/callsheets/[eventId]`.
  - **Открытый вопрос перенесён в раздел 9:** маршрут, по которому участник (без сессии) физически открывает свой колл-шит, ещё не выбран — сейчас есть только API-роут с поддержкой `?token=`.

### 8.1 Разовая ручная настройка (сделать один раз, до первого запуска админки)

1. Supabase Dashboard → **Authentication → Users → Add user** — создать пользователя-админа.
2. Supabase Dashboard → **SQL Editor**: `insert into admin_users (user_id) values ('<UUID>');`
3. Заполнить `.env.local` по образцу `.env.local.example`.

### 🔜 Оставшиеся дни

| День | Задача | Примечания с учётом изменений |
|---|---|---|
| **12** | `CallSheetDocument.tsx` (PDF) + `/api/callsheets/[id]/pdf`, блок погоды из `weather_snapshots` | Погода уже кэшируется, `event`-данные уже доступны через `/api/callsheets/[eventId]` — можно переиспользовать |
| **13** | Telegram webhook + уведомления (verify confirmed/denied, "добавлены реквизиты Kaspi", "подтверждён профиль") | Заодно решить открытый вопрос по маршруту участника (раздел 9) — если решение "через Telegram-ссылку", часть Дня 13 и открытый вопрос закрываются одним махом |
| **14** | `next-pwa`, `idb`-кэш (колл-шиты, сцены, weather_snapshots, аватары), `useOfflineSync.ts`, `DarkModeToggle.tsx`, `OfflineIndicator.tsx`, финальный QA | Проверить кэширование аватаров, иначе в офлайне будут битые картинки |

---

## 9. Открытые вопросы / на будущее (не блокеры, но держать в уме)

- **Маршрут участника для колл-шита ещё не выбран.** На Дне 11 сознательно сделан только `/api/callsheets/[eventId]` (JSON, поддерживает `?token=`), а UI-страницу для участника отложили. Варианты на выбор в начале Дня 12/13: (а) отдельная публичная страница `/callsheet/[eventId]?token=...`; (б) список смен участника внутри уже существующего `/invite/[token]/...`; (в) прямая ссылка, которую рассылает Telegram-бот на конкретный день (тогда естественно решается вместе с Днём 13).
- **Миграция `008_expenses_team_member_link.sql`** — существование известно по памяти чата, содержимое не сверялось в этой сессии. Проверить перед следующей правкой бюджета/команды.
- **`supabase/migrations/` не отобразилась в выводе `find`** в начале сессии Дня 11 — стоит перепроверить `ls` отдельно, не полагаться только на память.
- Формат `kaspi_phone` — валидировать как `8XXXXXXXXXX` (11 цифр, начинается с 8).
- WhatsApp-группа — только если конкретные партнёры явно попросят; по умолчанию вся автоматика на Telegram.
- `PaymentMethodSplit.tsx`, `SummaryCards.tsx`, `SmartSortList.tsx`, `ShootingCalendar.tsx` — существуют в дереве проекта, но не были предъявлены в этой сессии чата для ревью. При следующей серьёзной правке этих модулей — свериться с реальным содержимым файлов, не полагаться на описания из старой версии спеки.
