# 📚 StudyAI: AI Study Planner
 
A full-stack study planner that helps students organise subjects, tasks, exams and revision notes in one place, and uses AI to generate a daily study plan, answer doubts and create quizzes.
 
**🔗 Live demo:** https://ai-study-planner-chi-umber.vercel.app

## ✨ Features
 
| Module | What it does |
| --- | --- |
| **Dashboard** | Today's study plan, pending/completed counts, study streak, upcoming sessions and quick actions |
| **AI Planner** | Generates a daily plan from your pending tasks, priorities and deadlines, and updates itself as deadlines get closer |
| **Subjects** | Add, edit and delete subjects with priority and per-subject task progress |
| **Tasks** | Full CRUD with priority, difficulty, duration and due date; filter by status and subject; overdue / due-in-N-days badges |
| **Focus Mode** | Pomodoro-style focus timer with session history |
| **AI Tutor** | Ask a doubt and get an explanation from the AI assistant |
| **AI Quiz** | Generate multiple-choice quizzes from your subjects and notes |
| **Exams** | Exam countdowns (turn red when an exam is a week away), upcoming and past exams |
| **Calendar** | Month view of task deadlines and exams, with a day-wise detail panel |
| **Notes** | Revision notes per subject, which you can also quiz yourself on |
| **Analytics** | Daily study time (last 7 days), task-completion chart, subject-wise progress |
| **Activities** | Streaks and activity history |
| **Settings** | Profile and preferences |
 
Dark-mode UI, fully responsive layout.
 
---
 
## 🛠️ Tech Stack
 
- **Frontend:** Html, Css,JavaScript,React, Vite, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas with Mongoose
- **AI:** Gemini Ai Api for planning, tutoring and quiz generation
- **Authentication** JWT Auth
- **Deployment:** Vercel,Render

 
---
 
## 🚀 Getting Started
 
### Prerequisites
 
- Node.js 18+
- A MongoDB Atlas connection string
- An API key for the AI provider you use
### 1. Clone the repository
 
```bash
git https://github.com/AryanKhantwal
cd https://github.com/AryanKhantwal/ai-study-planner
```
 
### 2. Install dependencies
 
```bash
# frontend
npm install
 
# backend (if it lives in a separate folder)
cd server && npm install
```
 
### 3. Set up environment variables
 
Create a `.env` file (see `.env.example`):
 
```env
# Backend
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
AI_API_KEY=your_ai_provider_key
 
# Frontend
VITE_API_URL=http://localhost:5000
```
 
### 4. Run the app
 
```bash
# backend
npm run server
 
# frontend
npm run dev
```
 
The app runs at `http://localhost:5173`.
 
---
 
## ☁️ Deployment
 
The frontend is deployed on **Vercel**:
 
1. Push the project to GitHub.
2. Import the repo in Vercel and set the framework preset to **Vite**.
3. Add the environment variables above in the Vercel project settings.
4. Deploy.
---
 
## 🗺️ Roadmap
 
- [ ] JWT authentication (register / login)
- [ ] Export data as PDF / CSV
- [ ] Weekly goals
- [ ] Email / push reminders for exams and deadlines
- [ ] Mobile-first layout polish
---
 
## 👤 Author
 
**Aryan Kumar**
BCA student, Swami Rama Himalayan University, Uttarakhand
Focus: Full Stack / MERN Stack development
 
- GitHub: https://github.com/AryanKhantwal
- LinkedIn: [Profile](https://www.linkedin.com/in/aryan-khantwal-0698813ab/)
---
 
## 📄 License
 
This project is licensed under the MIT License.