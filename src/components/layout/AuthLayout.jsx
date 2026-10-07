import { Outlet } from "react-router-dom";
import { GraduationCap } from "lucide-react";

export default function AuthLayout() {
  return (
    <div className="min-h-svh w-full flex items-center justify-center px-4 py-10 relative overflow-hidden">
      {/* Ambient background accents */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-signal-500/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-violet-500/20 blur-[120px]" />

      <div className="relative w-full max-w-md animate-fade-up">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="h-10 w-10 rounded-xl bg-signal-gradient flex items-center justify-center">
            <GraduationCap size={22} className="text-white" strokeWidth={2.25} />
          </div>
          <span className="font-display font-semibold text-2xl text-mist-100 tracking-tight">
            Study<span className="text-signal-400">AI</span>
          </span>
        </div>

        <div className="surface p-7 sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
