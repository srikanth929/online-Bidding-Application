import React, { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle, AlertCircle, X, Bell } from "lucide-react";

export interface ToastMessage {
  id: string;
  text: string;
  type: "success" | "error" | "info";
}

interface ToastProps {
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
}

export default function Toast({ toasts, removeToast }: ToastProps) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none" id="toast-container">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={removeToast} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast, onClose }: { toast: ToastMessage; onClose: (id: string) => void; key?: string }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(toast.id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast.id, onClose]);

  const colors = {
    success: {
      bg: "bg-emerald-950/95 border-emerald-500 text-emerald-100",
      icon: <CheckCircle className="text-emerald-400 w-5 h-5 flex-shrink-0" />,
    },
    error: {
      bg: "bg-rose-950/95 border-rose-500 text-rose-100",
      icon: <AlertCircle className="text-rose-400 w-5 h-5 flex-shrink-0" />,
    },
    info: {
      bg: "bg-amber-950/95 border-amber-500 text-amber-100",
      icon: <Bell className="text-amber-400 w-5 h-5 flex-shrink-0" />,
    }
  };

  const currentType = colors[toast.type] || colors.info;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 50, scale: 0.95 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-2xl backdrop-blur-md ${currentType.bg}`}
      id={`toast-${toast.id}`}
    >
      {currentType.icon}
      <div className="flex-grow text-sm font-medium leading-relaxed">
        {toast.text}
      </div>
      <button
        onClick={() => onClose(toast.id)}
        className="text-gray-400 hover:text-white transition-colors duration-200"
        id={`close-toast-${toast.id}`}
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
