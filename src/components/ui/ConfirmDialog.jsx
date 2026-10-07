import { AlertTriangle } from "lucide-react";
import Modal from "./Modal";

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description,
  confirmLabel = "Delete",
  danger = true,
}) {
  return (
    <Modal open={open} onClose={onClose} title="" maxWidth="max-w-sm">
      <div className="text-center -mt-2">
        <div
          className={`h-11 w-11 rounded-xl border flex items-center justify-center mx-auto mb-4 ${
            danger
              ? "bg-bad-500/15 border-bad-500/30 text-bad-400"
              : "bg-signal-gradient-soft border-signal-500/20 text-signal-400"
          }`}
        >
          <AlertTriangle size={20} strokeWidth={1.75} />
        </div>
        <h3 className="font-display font-semibold text-mist-100">{title}</h3>
        {description && <p className="text-sm text-mist-500 mt-2">{description}</p>}
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={danger ? "btn-danger flex-1" : "btn-primary flex-1"}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
