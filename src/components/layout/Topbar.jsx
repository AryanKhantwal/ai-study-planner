import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, LogOut, Settings, ChevronDown } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Topbar({ onMenuClick, title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const initials = (user?.name || "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-16 flex items-center justify-between gap-4 px-4 lg:px-8
      bg-ink-950/80 backdrop-blur-xl border-b border-ink-700/80">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden text-mist-500 hover:text-mist-100 p-1.5 -ml-1.5"
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
        <h1 className="font-display font-semibold text-lg text-mist-100 truncate">{title}</h1>
      </div>

      <div className="relative shrink-0" ref={menuRef}>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-full hover:bg-ink-700/60 transition-colors"
        >
          <div className="h-8 w-8 rounded-full bg-signal-gradient flex items-center justify-center text-xs font-semibold text-white">
            {initials}
          </div>
          <span className="hidden sm:block text-sm font-medium text-mist-300 max-w-[10rem] truncate">
            {user?.name || "Student"}
          </span>
          <ChevronDown size={16} className="text-mist-700" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-52 surface p-1.5 animate-fade-up origin-top-right">
            <div className="px-2.5 py-2 border-b border-ink-600/60 mb-1">
              <p className="text-sm font-medium text-mist-100 truncate">{user?.name}</p>
              <p className="text-xs text-mist-500 truncate">{user?.email}</p>
            </div>
            <button
              onClick={() => {
                setMenuOpen(false);
                navigate("/settings");
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-sm text-mist-300 hover:bg-ink-700/70 hover:text-mist-100"
            >
              <Settings size={15} /> Settings
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                logout();
                navigate("/login");
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-sm text-bad-400 hover:bg-bad-500/10"
            >
              <LogOut size={15} /> Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
