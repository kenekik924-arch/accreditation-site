# Accreditation Post Manager

Мэдээллийн технологийн итгэмжлэлийн мэдээ, мэдээллийн систем.
Оюутан бие даасан даалгавар.

## Ашигласан технологи

- **Backend:** Flask (Python REST API)
- **Database:** MySQL 5.7 (Docker)
- **Frontend:** HTML, CSS, JavaScript, Bootstrap 5
- **Контейнер:** Docker, docker-compose

## Архитектур

```
Frontend (HTML/JS)  ↔  Backend (Flask API)  ↔  MySQL Database
                           Docker Compose
```

## Төслийн бүтэц

```
accreditation-site/
├── backend/
│   ├── app.py              # Flask REST API (routes)
│   ├── db.py               # MySQL холболт, retry логик
│   ├── requirements.txt
│   └── Dockerfile
├── templates/
│   ├── index.html          # Нийтийн хуудас (мэдээ харах)
│   └── admin.html          # Админ удирдлага (login + CRUD)
├── static/
│   ├── css/app.css
│   └── js/admin.js
├── docker-compose.yml
└── README.md
```

## REST API Endpoint-ууд

| Method | URL | Тайлбар | Нэвтрэх шаардана |
|--------|-----|---------|------------------|
| GET    | `/posts`           | Бүх мэдээг авах        | Үгүй |
| POST   | `/posts`           | Шинэ мэдээ нэмэх       | Тийм |
| PUT    | `/posts/<id>`      | Мэдээ засах            | Тийм |
| DELETE | `/posts/<id>`      | Мэдээ устгах           | Тийм |
| POST   | `/api/login`       | Админ нэвтрэх          | — |
| POST   | `/api/logout`      | Гарах                  | — |
| GET    | `/api/me`          | Нэвтрэлтийн төлөв      | — |

## Өгөгдлийн сан

`posts` хүснэгт автоматаар үүснэ:

| Багана      | Төрөл        | Тайлбар |
|-------------|--------------|---------|
| id          | INT PK AI    | Дугаар  |
| title       | VARCHAR(255) | Гарчиг  |
| content     | TEXT         | Агуулга |
| created_at  | TIMESTAMP    | Огноо   |

## Ажиллуулах заавар

### 1. Шаардлага
- Docker & docker-compose суулгасан байх

### 2. Асаах
Төслийн фолдерт:
```bash
docker-compose up --build
```

### 3. Нээх
- **Нийтийн хуудас:** http://localhost:5000
- **Админ панел:** http://localhost:5000/admin

### 4. Админ нэвтрэх
- Хэрэглэгчийн нэр: `admin`
- Нууц үг: `admin123`
- Админ код: `2026`

### 5. Зогсоох
```bash
docker-compose down
```

## Админ боломжууд (CRUD)

- ✅ **Create** — Шинэ мэдээ нэмэх
- ✅ **Read** — Бүх мэдээ харах
- ✅ **Update** — Засах (modal)
- ✅ **Delete** — Устгах (баталгаажуулалттай)

## Онцлогууд

- Сессийн нэвтрэлт (Flask session)
- Нэмэлт админ код (PIN) хамгаалалт
- Docker-д MySQL healthcheck + retry
- UTF-8 (кирилл үсэг бүрэн дэмжинэ)
- Loading, empty state, toast мэдэгдэл
- Responsive дизайн (Bootstrap 5)
