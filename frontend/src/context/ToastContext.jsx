import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

const ToastContext = createContext(null);

// Global dispatcher reference so toast can be called without hook if preferred:
// e.g. import { toast } from "../context/ToastContext.jsx"; toast.success("...");
let globalDispatcher = null;

export const toast = {
  success: (msg, duration) => globalDispatcher?.(msg, "success", duration),
  error: (msg, duration) => globalDispatcher?.(msg, "error", duration),
  warning: (msg, duration) => globalDispatcher?.(msg, "warning", duration),
  info: (msg, duration) => globalDispatcher?.(msg, "info", duration),
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = "info", duration = 3800) => {
      const id = Date.now() + Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, message, type, duration }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  useEffect(() => {
    globalDispatcher = addToast;
    return () => {
      globalDispatcher = null;
    };
  }, [addToast]);

  const value = {
    addToast,
    removeToast,
    success: (msg, dur) => addToast(msg, "success", dur),
    error: (msg, dur) => addToast(msg, "error", dur),
    warning: (msg, dur) => addToast(msg, "warning", dur),
    info: (msg, dur) => addToast(msg, "info", dur),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast Notification Container */}
      <div
        className="toast-container"
        style={{
          position: "fixed",
          top: "20px",
          right: "20px",
          zIndex: 999999,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          maxWidth: "420px",
          width: "calc(100% - 40px)",
          pointerEvents: "none",
        }}
      >
        <style>{`
          @keyframes toastSlideIn {
            from {
              transform: translateX(110%);
              opacity: 0;
            }
            to {
              transform: translateX(0);
              opacity: 1;
            }
          }
          .toast-item {
            animation: toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            pointer-events: auto;
          }
        `}</style>

        {toasts.map((t) => {
          const isSuccess = t.type === "success";
          const isError = t.type === "error";
          const isWarning = t.type === "warning";

          const bg = isSuccess
            ? "#ecfdf5"
            : isError
            ? "#fef2f2"
            : isWarning
            ? "#fffbeb"
            : "#eff6ff";

          const border = isSuccess
            ? "#6ee7b7"
            : isError
            ? "#fca5a5"
            : isWarning
            ? "#fde68a"
            : "#bfdbfe";

          const color = isSuccess
            ? "#065f46"
            : isError
            ? "#991b1b"
            : isWarning
            ? "#92400e"
            : "#1e40af";

          const icon = isSuccess ? "✅" : isError ? "❌" : isWarning ? "⚠️" : "ℹ️";

          return (
            <div
              key={t.id}
              className="toast-item"
              style={{
                backgroundColor: bg,
                border: `1px solid ${border}`,
                color,
                borderRadius: "10px",
                padding: "12px 16px",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "12px",
                boxShadow: "0 8px 20px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.06)",
                fontSize: "13px",
                fontWeight: "500",
                lineHeight: "1.4",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", flex: 1 }}>
                <span style={{ fontSize: "16px", flexShrink: 0, marginTop: "1px" }}>{icon}</span>
                <span style={{ wordBreak: "break-word" }}>{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "inherit",
                  opacity: 0.6,
                  padding: "0 2px",
                  fontSize: "14px",
                  lineHeight: 1,
                  marginTop: "2px",
                }}
                title="ዝጋ (Dismiss)"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return toast;
  }
  return ctx;
};

export default toast;

