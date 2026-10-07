import { useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";


export default function SyncBanner() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    const onError = (e) => setMessage(e.detail || "Some changes could not be saved.");
    window.addEventListener("asp:syncerror", onError);
    return () => window.removeEventListener("asp:syncerror", onError);
  }, []);

  if (!message) return null;

  return (
    <div role="alert" className="mb-5 flex items-start gap-2 bg-bad-500/10 border border-bad-500/30 text-bad-400 text-sm rounded-lg px-3.5 py-2.5">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      <span className="flex-1">{message} Refresh the page to see what was saved.</span>
      <button onClick={() => setMessage("")} aria-label="Dismiss" className="p-0.5 hover:text-mist-100">
        <X size={16} />
      </button>
    </div>
  );
}
