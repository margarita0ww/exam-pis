) IDEF0 
A0: Управление сменами, наблюдениями за растениями и отчётами

Inputs (I): регистрации пользователей/подтверждения ролей, полигоны зон, график смен, данные о растениях из Google Sheets (вид, тип, угроза, время, координаты), критерии отчета (период+зоны)

Controls (C): политики ролей (user/employee/manager), JWT-авторизация, OAuth-область доступа Google, правила временных слотов (08:00-12:00, 12:00-16:00, 16:00-20:00)

Outputs (O): созданные смены, события в Google Calendar, сохраненные данные о растениях, созданные документы в Google Docs с отчетами по растениям

Mechanisms (M): backend-сервисы (Express/TS), Prisma+PostgreSQL, Google APIs (OAuth/Calendar/Sheets/Docs)

A1: Регистрация и подтверждение пользователей

I: данные регистрации, Google OAuth token/code

C: роли user/employee/manager

O: user без роли → подтвержден employee, manager создан автоматически

M: Prisma seed, Auth сервис

A2: Управление зонами

I: имя зоны и polygon (массив координат)

C: права manager, валидация полигона

O: сохраненная Zone с polygon JSON

M: Zone service + Leaflet-подбор полигона во frontend

A3: Назначение смен

I: дата+время+зона, employeeId

C: role-check manager, наличие Google refresh_token у employee

O: Shift в БД + событие в Google Calendar

M: Shift service + Google Calendar API

A4: Управление данными о растениях

I: ручной ввод через API (вид, тип, угроза, время, координаты, зона), массовый импорт из Google Sheets

C: права employee/manager для создания, права manager для импорта, валидация координат (lat: -90..90, lng: -180..180)

O: сохраненные записи Plants в БД, возможность фильтрации по дате и зоне

M: Plants service + Google Sheets API

A5: Генерация отчетов о растениях

I: период (дата начала, дата окончания), выбранные зоны (опционально)

C: права manager, доступ к Google Docs (tokens), группировка по дням и временным слотам (08-12, 12-16, 16-20)

O: созданный Google Docs документ с HTML-таблицей, агрегированная статистика: по дням, по типам растений (трава, кустарник, дерево), по временным слотам, отдельно "всего" и "под угрозой"

M: Reports service + Google Docs API

2) ER-диаграмма 
Сущности:

Role(id, name) — USER, EMPLOYEE, MANAGER

User(id, username, email?, passwordHash?, roleId?, googleRefreshToken?, googleTokenUpdatedAt?)

Zone(id, name, polygon: Json, createdById)

Shift(id, zoneId, employeeId, createdById, startAt, endAt, googleEventId?)

Plant(id, species, type: PlantType, isEndangered, detectedAt, latitude, longitude, zoneId, createdAt, updatedAt) — НОВАЯ

Report(id, createdById, fromAt, toAt, zoneIds Int[], googleDocId?, googleDocUrl?, summary?)

Связи:

Role 1 — N User (User.roleId → Role.id, roleId nullable)

User 1 — N Zone (createdById → User.id)

User 1 — N Shift как employee (employeeId → User.id)

User 1 — N Shift как createdBy (createdById → User.id)

Zone 1 — N Shift (zoneId → Zone.id)

Zone 1 — N Plant (zoneId → Zone.id) — НОВАЯ

Report — User (createdById → User.id)

Ограничения:

Plant уникальна по (zoneId, detectedAt, latitude, longitude) — предотвращает дубликаты

Plant.type — ENUM (GRASS, SHRUB, TREE)

Plant.isEndangered — boolean, указывает на опасность уничтожения

3) Use Case 
User:

Register (создать аккаунт, role отсутствует до подтверждения manager)

Login

OAuth Google (подключить Google для дальнейших интеграций)

Employee:

Login

OAuth Google

Просмотр своих смен

Создание записей о растениях — НОВОЕ

Вид растения

Тип (трава/кустарник/дерево)

Опасность уничтожения

Время обнаружения

GPS координаты

Выбор зоны

Manager:

Confirm pending users → назначить role employee

Create zone (polygon через карту)

Create shifts (дата+время+зона, привязка к employeeId)

Импорт растений из Google Sheets — НОВОЕ

Генерация отчета о растениях — ОБНОВЛЕНО

Выбор периода (дата начала, дата окончания)

Выбор зон (опционально)

Получение таблицы:

Группировка по дням

Разбивка по временным слотам (08:00-12:00, 12:00-16:00, 16:00-20:00)

По типам растений (трава, кустарник, дерево)

Колонки: "всего" и "под угрозой"

Автоматическое создание Google Docs документа с отчетом

4) Deployment 
text
┌─────────────────────────────────────────────────────────────┐
│                         Client                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  React Frontend (Vite)                              │   │
│  │  - Карта (Leaflet) для зон                          │   │
│  │  - Формы для ввода растений с GPS                   │   │
│  │  - Отображение отчетов                              │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Node/Express)                    │
│  Port: 4000                                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Services:                                          │   │
│  │  - Auth, Roles, Zones, Shifts                       │   │
│  │  - Plants (CRUD, import from Sheets)  ← НОВЫЙ      │   │
│  │  - Reports (aggregation by day/slot)   ← ОБНОВЛЕН  │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
           │                              │
           ▼                              ▼
┌─────────────────────┐    ┌─────────────────────────────────┐
│   PostgreSQL        │    │      Google Cloud APIs          │
│   (managed DB)      │    │  ┌──────────────────────────┐  │
│                     │    │  │ OAuth 2.0                │  │
│  Tables:            │    │  │ - User authentication    │  │
│  - users            │    │  └──────────────────────────┘  │
│  - roles            │    │  ┌──────────────────────────┐  │
│  - zones            │    │  │ Sheets API               │  │
│  - shifts           │    │  │ - Import plants          │  │
│  - plants (НОВАЯ)   │    │  └──────────────────────────┘  │
│  - reports          │    │  ┌──────────────────────────┐  │
│                     │    │  │ Calendar API             │  │
│                     │    │  │ - Create shift events    │  │
│                     │    │  └──────────────────────────┘  │
│                     │    │  ┌──────────────────────────┐  │
│                     │    │  │ Docs API                 │  │
│                     │    │  │ - Generate reports       │  │
│                     │    │  └──────────────────────────┘  │
└─────────────────────┘    └─────────────────────────────────┘
