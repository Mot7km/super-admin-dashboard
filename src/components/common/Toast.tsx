import React, { useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastContext, type ToastMessage, type ToastType } from './useToast';

export type { ToastType, ToastMessage };

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Render Container */}
      <div className="fixed bottom-5 inset-e-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 pb-safe">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border p-3.5 glass-obsidian shadow-[0_18px_40px_rgba(4,8,19,0.82)] text-xs font-semibold transition-all duration-300 ${
              toast.type === 'success'
                ? 'border-[#14B8A6]/40 text-[#5EEAD4]'
                : toast.type === 'error'
                  ? 'border-[#F43F5E]/40 text-[#FDA4AF]'
                  : 'border-[#38BDF8]/35 text-[#7DD3FC]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />}
              {toast.type === 'error' && <AlertCircle className="h-4 w-4 text-[#F43F5E] shrink-0" />}
              {toast.type === 'info' && <Info className="h-4 w-4 text-[#38BDF8] shrink-0" />}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};