import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import SyncBanner from "../common/SyncBanner";

const TITLES = {
  "/dashboard": "Dashboard",
  "/subjects": "Subjects",
  "/tasks": "Tasks",
  "/planner": "AI Smart Study Planner",
  "/focus": "Focus Mode",
  "/assistant": "Academic AI Tutor",
  "/exams": "Exams",
  "/calendar": "Calendar",
  "/notes": "Notes",
  "/quiz": "AI Quiz",
  "/analytics": "Progress & Analytics",
  "/activities": "Daily Activities",
  "/settings": "Settings",
};

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = TITLES[location.pathname] || "Study AI";

  return (
    <div className="min-h-svh flex bg-ink-950">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8 max-w-[1400px] w-full mx-auto">
          <SyncBanner />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
