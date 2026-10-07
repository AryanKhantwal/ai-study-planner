import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { RequireAuth, RedirectIfAuthed, RequireOnboarding } from "./components/common/RouteGuards";

import AuthLayout from "./components/layout/AuthLayout";
import AppLayout from "./components/layout/AppLayout";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import Subjects from "./pages/Subjects";
import Tasks from "./pages/Tasks";
import Planner from "./pages/Planner";
import Focus from "./pages/Focus";
import Assistant from "./pages/Assistant";
import Analytics from "./pages/Analytics";
import Activities from "./pages/Activities";
import Exams from "./pages/Exams";
import Notes from "./pages/Notes";
import Calendar from "./pages/Calendar";
import Quiz from "./pages/Quiz";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Public-only routes: signed-in users get redirected away */}
          <Route element={<RedirectIfAuthed />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
            </Route>
          </Route>

          {/* Authenticated routes */}
          <Route element={<RequireAuth />}>
            {/* Onboarding is authenticated but intentionally outside the app shell */}
            <Route element={<AuthLayout />}>
              <Route path="/onboarding" element={<Onboarding />} />
            </Route>

            {/* Full app shell — requires onboarding to be complete */}
            <Route element={<RequireOnboarding />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/subjects" element={<Subjects />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/planner" element={<Planner />} />
                <Route path="/focus" element={<Focus />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/exams" element={<Exams />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/notes" element={<Notes />} />
                <Route path="/quiz" element={<Quiz />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/activities" element={<Activities />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
