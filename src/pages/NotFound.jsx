import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-svh flex items-center justify-center px-4">
      <div className="surface p-10 text-center max-w-sm animate-fade-up">
        <div className="h-12 w-12 rounded-xl bg-signal-gradient-soft border border-signal-500/20 flex items-center justify-center mb-4 mx-auto">
          <Compass size={22} className="text-signal-400" strokeWidth={1.75} />
        </div>
        <h1 className="font-display font-semibold text-xl text-mist-100">Page not found</h1>
        <p className="text-sm text-mist-500 mt-2">
          The page you're looking for doesn't exist or has moved.
        </p>
        <Link to="/dashboard" className="btn-primary mt-6 inline-flex">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
