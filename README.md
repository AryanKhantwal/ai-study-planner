# AI Study Planner

A full-stack MERN study app: plan subjects and tasks, run focus sessions, track streaks and analytics, keep notes, count down to exams, and ask an AI tutor (Google Gemini) for help or a practice quiz.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS, Recharts, Lucide icons |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB Atlas |
| Auth & security | JWT, bcrypt password hashing, Helmet, rate limiting |
| AI | Google Gemini API (called only from the server, so the key stays private) |

## Features

- Sign up / log in with JWT; every user only sees their own data
- Subjects with difficulty, colour and weekly study-hour goals
- Tasks with deadlines, priority and estimated time
- AI Smart Planner that orders tasks by deadline, priority and difficulty
- Focus timer with session history
- Daily streaks and an analytics dashboard
- Exams with countdowns, notes per subject, and a calendar of deadlines and exams
- AI tutor chat and AI quiz generator (from a topic or from your own notes)
- Export your data (JSON/CSV), change password, delete account

## Run it locally

1. Install: `npm install`
2. Copy `.env.example` to `.env` and fill in:
   - `MONGODB_URI` from MongoDB Atlas (include a database name, e.g. `/studyplanner`)
   - `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `GEMINI_API_KEY` from https://aistudio.google.com/apikey
3. Start frontend and backend together: `npm run dev`
4. Open http://localhost:5173

Never commit `.env`.

## Project structure

```
server/
  index.js          Express app, AI tutor + quiz routes, static hosting
  config/db.js      MongoDB connection
  models/           Mongoose schemas (User, Subject, Task, FocusSession, Exam, Note, ...)
  routes/auth.js    signup, login, profile, change password, delete account
  routes/data.js    REST routes for all user data
  middleware/       JWT check, error handler
src/
  pages/            Dashboard, Subjects, Tasks, Planner, Focus, Exams, Calendar, Notes, Quiz, ...
  context/          AuthContext (login state)
  utils/api.js      fetch wrapper that adds the token
  utils/storage.js  data layer: in-memory cache that syncs every change to the API
```

## Deploy (one service on Render)

The Express server also serves the built frontend, so one Render web service runs everything.

1. Push the project to GitHub.
2. In MongoDB Atlas, under Network Access, allow access from anywhere (`0.0.0.0/0`) so Render can connect.
3. On Render create a **Web Service** from the repo:
   - Build command: `npm install --include=dev && npm run build`
   - Start command: `npm start`
4. Add environment variables: `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
5. Open the `onrender.com` URL. Free instances sleep when idle, so the first load can take about a minute.

## Screenshots

Add screenshots of the dashboard, planner and analytics here.
