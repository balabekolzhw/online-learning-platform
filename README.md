# Online Learning Platform

Полнофункциональная онлайн-платформа для обучения с тремя типами пользователей: Администратор, Учитель и Студент.

## Возможности

### Для Администраторов
- Просмотр статистики платформы
- Управление пользователями
- Удаление пользователей
- Доступ ко всем функциям платформы

### Для Учителей
- Создание и управление курсами
- Добавление уроков к курсам
- Создание тестов и вопросов
- Просмотр статистики студентов

### Для Студентов
- Просмотр доступных курсов
- Запись на курсы
- Прохождение уроков
- Сдача тестов
- Отслеживание прогресса обучения

## Технологии

### Backend
- Node.js
- Express.js
- PostgreSQL
- JWT для аутентификации
- bcryptjs для хеширования паролей

### Frontend
- React
- React Router
- Axios
- Context API для управления состоянием

## Установка и запуск

### Предварительные требования

- Node.js (версия 14 или выше)
- PostgreSQL (версия 12 или выше)
- npm или yarn

### 1. Клонирование репозитория

```bash
cd online-learning-platform
```

### 2. Настройка базы данных PostgreSQL

Создайте базу данных PostgreSQL:

```bash
# Войдите в PostgreSQL
psql -U postgres

# Создайте базу данных
CREATE DATABASE online_learning;

# Выйдите из PostgreSQL
\q
```

### 3. Настройка Backend

```bash
# Перейдите в директорию backend
cd backend

# Установите зависимости
npm install

# Создайте файл .env на основе .env.example
cp .env.example .env

# Отредактируйте .env и укажите ваши настройки PostgreSQL
```

Пример содержимого `.env`:
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=online_learning
DB_USER=postgres
DB_PASSWORD=your_password_here
JWT_SECRET=your_super_secret_jwt_key_change_this
NODE_ENV=development
```

### 4. Инициализация базы данных

```bash
# Находясь в директории backend, выполните:
npm run init-db
```

Это создаст все необходимые таблицы и пользователей по умолчанию:
- **Admin**: admin@learning.com / admin123
- **Teacher**: teacher@learning.com / teacher123
- **Student**: student@learning.com / student123

### 5. Запуск Backend

```bash
# Для разработки (с автоперезагрузкой):
npm run dev

# Для продакшена:
npm start
```

Backend будет доступен по адресу: `http://localhost:5000`

### 6. Настройка Frontend

```bash
# Откройте новый терминал и перейдите в директорию frontend
cd frontend

# Установите зависимости
npm install
```

### 7. Запуск Frontend

```bash
# Запустите React приложение
npm start
```

Frontend будет доступен по адресу: `http://localhost:3000`

## Использование

### Вход в систему

1. Откройте браузер и перейдите на `http://localhost:3000`
2. Нажмите "Login" в навигационном меню
3. Используйте один из демо-аккаунтов:

**Администратор:**
- Email: admin@learning.com
- Password: admin123

**Учитель:**
- Email: teacher@learning.com
- Password: teacher123

**Студент:**
- Email: student@learning.com
- Password: student123

### Регистрация нового пользователя

1. Нажмите "Register" в навигационном меню
2. Заполните форму регистрации
3. Выберите роль: Teacher или Student
4. После регистрации вы будете автоматически авторизованы

### Создание курса (для Учителей)

1. Войдите как учитель
2. Перейдите в Teacher Dashboard
3. Нажмите "Create New Course"
4. Заполните информацию о курсе
5. После создания курса, вы можете добавить уроки и тесты

### Запись на курс (для Студентов)

1. Войдите как студент
2. Перейдите в раздел "Courses"
3. Выберите интересующий курс
4. Нажмите "Enroll Now"
5. Курс появится в вашем Student Dashboard

## API Endpoints

### Аутентификация
- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход

### Курсы
- `GET /api/courses` - Получить все курсы
- `GET /api/courses/:id` - Получить курс по ID
- `POST /api/courses` - Создать курс (teacher/admin)
- `PUT /api/courses/:id` - Обновить курс (teacher/admin)
- `DELETE /api/courses/:id` - Удалить курс (teacher/admin)
- `GET /api/courses/teacher/my-courses` - Курсы учителя

### Уроки
- `POST /api/lessons` - Создать урок (teacher/admin)
- `PUT /api/lessons/:id` - Обновить урок (teacher/admin)
- `DELETE /api/lessons/:id` - Удалить урок (teacher/admin)
- `GET /api/lessons/:id` - Получить урок

### Записи на курсы
- `POST /api/enrollments` - Записаться на курс (student)
- `GET /api/enrollments/my-courses` - Мои курсы (student)
- `GET /api/enrollments/check/:course_id` - Проверить запись
- `PUT /api/enrollments/:course_id/progress` - Обновить прогресс

### Тесты
- `POST /api/tests` - Создать тест (teacher/admin)
- `GET /api/tests/:id` - Получить тест
- `POST /api/tests/:id/submit` - Отправить ответы (student)
- `GET /api/tests/:id/results` - Результаты тестов

### Пользователи
- `GET /api/users` - Все пользователи (admin)
- `GET /api/users/profile` - Профиль текущего пользователя
- `GET /api/users/stats` - Статистика пользователя
- `DELETE /api/users/:id` - Удалить пользователя (admin)

## Структура проекта

```
online-learning-platform/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── courses.js
│   │   ├── lessons.js
│   │   ├── enrollments.js
│   │   ├── tests.js
│   │   └── users.js
│   ├── scripts/
│   │   └── initDatabase.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js
│   │   ├── components/
│   │   │   ├── Navbar.js
│   │   │   └── PrivateRoute.js
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── teacher/
│   │   │   ├── student/
│   │   │   ├── Home.js
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Courses.js
│   │   │   └── CourseDetail.js
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   └── package.json
└── README.md
```

## Безопасность

- Пароли хешируются с использованием bcryptjs
- JWT токены для аутентификации
- Защита роутов на основе ролей пользователей
- Валидация входных данных
- CORS настроен для безопасности

## Возможные улучшения

- Добавить загрузку файлов (видео, документы)
- Реализовать систему уведомлений
- Добавить чат между студентами и учителями
- Интеграция с видео-платформами
- Сертификаты о прохождении курсов
- Система рейтингов и отзывов
- Поиск и фильтрация курсов
- Мобильное приложение

## Решение проблем

### Ошибка подключения к базе данных

Убедитесь, что:
1. PostgreSQL запущен
2. Данные в .env файле корректны
3. База данных создана

### Backend не запускается

```bash
# Проверьте, что все зависимости установлены
cd backend
npm install

# Проверьте, что порт 5000 не занят
lsof -i :5000
```

### Frontend не может подключиться к Backend

Убедитесь, что:
1. Backend запущен на порту 5000
2. В package.json frontend правильно настроен proxy

## Лицензия

MIT

## Контакты

Если у вас есть вопросы или предложения, создайте issue в репозитории.
