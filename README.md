# MORIZO — городские квесты для подростков

Веб-приложение для городских квестов 14–17 лет: каталог маршрутов, командное прохождение, авторский редактор с проверкой от Mistral AI, 3D-аватары и админ-панель.

## Стек

- **Фронтенд:** React 19 + Vite 7 + TailwindCSS v4 + Wouter + TanStack Query + Framer Motion + Three.js (через `@react-three/fiber`).
- **Бэкенд:** Node.js (Express 5), монорепо на pnpm. API встроен в dev-сервер Vite.
- **БД:** PostgreSQL + Drizzle ORM.
- **AI:** Mistral AI (`mistral-small-latest`). Без ключа работает встроенная эвристика.

---

## Запуск на Windows (локально через Node.js)

### 1. Установи инструменты

| Что | Где скачать | Версия |
|-----|------------|--------|
| Node.js | <https://nodejs.org/> | **20 LTS или новее** |
| pnpm | в PowerShell: `npm install -g pnpm` | 10+ |
| Git | <https://git-scm.com/download/win> | любая свежая |
| PostgreSQL | <https://www.postgresql.org/download/windows/> | 15+ |

После установки PostgreSQL запусти **pgAdmin** (поставляется вместе) и:

1. Подключись к локальному серверу (пароль ты задал при установке).
2. Создай новую базу: правый клик на `Databases` → `Create` → `Database…` → имя `morizo` → Save.

> Альтернатива: открой `psql` через меню «Пуск» и выполни `CREATE DATABASE morizo;`.

### 2. Скачай проект

```powershell
git clone <URL_РЕПОЗИТОРИЯ> morizo
cd morizo
```

### 3. Создай файл `.env` в корне проекта

Скопируй блок ниже в новый файл `.env` и подставь свой пароль PostgreSQL вместо `YOUR_PASSWORD`:

```env
# База данных (обязательно)
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/morizo

# Сессии (обязательно — любая случайная длинная строка)
SESSION_SECRET=please-change-me-to-a-long-random-string

# Mistral AI (опционально — без ключа сработает эвристика)
# Получить ключ: https://console.mistral.ai/api-keys
MISTRAL_API_KEY=
MISTRAL_MODEL=mistral-small-latest
```

> Если PostgreSQL установлен с другим пользователем/портом — поправь `DATABASE_URL` соответственно.

### 4. Поставь зависимости и накати схему БД

```powershell
pnpm install
pnpm --filter @workspace/db run push
```

Команда `push` создаст все таблицы в базе `morizo`. Если будет вопрос про деструктивные изменения — отвечай `No`.

### 5. (Опционально) Заполни демо-данными

```powershell
pnpm --filter @workspace/db run seed
```

После сидинга появятся демо-аккаунты:

| Роль | Email | Пароль |
|------|-------|--------|
| Модератор | `moderator@morizo.app` | `demo123` |
| Игрок | `player@morizo.app` | `demo123` |

### 6. Запусти приложение

```powershell
pnpm --filter @workspace/morizo run dev
```

Открой в браузере: <http://localhost:5173/morizo/>

> Vite печатает реальный URL в консоли — используй его, если порт занят.

---

## Возможности проекта

- **3D на главной** — анимированный город из Three.js + парящий орб с дисторшн-материалом.
- **3D-аватар в профиле** — конструктор формы/цвета/скорости; конфиг сохраняется локально на устройстве.
- **Splash-экран** — анимированная загрузка с пульсирующими кольцами при первом входе.
- **Анимированный фон** — три плавающих градиентных пятна + сетка + шум, реагирует на тему.
- **Mistral AI** — `/ai/validate-quest` и `/ai/quest-assist` используют Mistral, если задан `MISTRAL_API_KEY`. Иначе — эвристика и стаб.
- **Мобильная нижняя навигация** — фикс-нав на маленьких экранах с safe-area паддингом.
- **Админ-панель** — поиск пользователей, пай-чарт сложности, топ городов, проверка статуса AI, быстрые ссылки.
- **3 темы** — neon / sunset / mono, переключаются на главной и в профиле.

---

## Полезные команды

```powershell
# Подтянуть свежую схему в БД (после pull)
pnpm --filter @workspace/db run push

# Сбросить и перезаполнить (вызовет drop таблиц!)
pnpm --filter @workspace/db run seed

# Запустить только морриз (фронт + встроенный API)
pnpm --filter @workspace/morizo run dev

# Сборка прод-бандла
pnpm --filter @workspace/morizo run build
```

---

## Решение проблем

**`Error: connect ECONNREFUSED 127.0.0.1:5432`**
PostgreSQL не запущен. Открой **Службы Windows** (`services.msc`) → найди `postgresql-x64-XX` → Start.

**`password authentication failed for user "postgres"`**
Неправильный пароль в `DATABASE_URL`. Перепроверь — это пароль, который ты задал при установке PostgreSQL.

**`pnpm: command not found`**
Открой PowerShell **от имени администратора** и выполни:
```powershell
npm install -g pnpm
```
Закрой и снова открой PowerShell.

**Порт 5173 занят**
Vite автоматически возьмёт следующий свободный (5174…). Смотри URL в консоли.

**3D не загружается / экран чёрный**
Обнови видеодрайверы. WebGL должен быть включён в браузере (проверка: <https://get.webgl.org/>).

**AI не отвечает**
Если ключа Mistral нет — это нормально, работает встроенная эвристика. Если ключ задан, но 401 — проверь его на <https://console.mistral.ai/>.

---

## Структура

```
artifacts/
  morizo/         # фронтенд (React + Vite)
  api-server/     # маршруты Express, встроенные в Vite
lib/
  db/             # Drizzle-схема и клиент
  api-zod/        # сгенерированные DTO (orval)
  api-client-react/ # сгенерированные хуки React Query
```

Главные файлы новых фич:
- `artifacts/morizo/src/components/hero-3d.tsx` — 3D-сцена главной
- `artifacts/morizo/src/components/avatar-3d.tsx` — редактор/просмотр 3D-аватара
- `artifacts/morizo/src/components/animated-bg.tsx` — анимированный фон
- `artifacts/morizo/src/components/loading-screen.tsx` — splash и инлайн-лоадер
- `artifacts/morizo/src/components/bottom-nav.tsx` — мобильная нижняя нав
- `artifacts/api-server/src/routes/ai.ts` — интеграция Mistral

---

Готово. Если что-то идёт не так — смотри раздел «Решение проблем» выше.
