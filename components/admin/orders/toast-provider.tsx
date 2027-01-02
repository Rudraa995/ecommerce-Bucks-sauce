"use client";


import { faCircleExclamation, faCircleCheck, faXmark, faCircleXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error" | "info";

type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
};

type ToastContextValue = {
  toast: (message: string, variant?: ToastVariant) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, variant: ToastVariant = "success") => {
    const id = Date.now() + Math.random();
    setItems((current) => [...current, { id, message, variant }]);
    window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const remove = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
      >
        {items.map((item) => {
          const Icon =
            item.variant === "error"
              ? faCircleXmark
              : item.variant === "info"
                ? faCircleExclamation
                : faCircleCheck;
          return (
            <div
              key={item.id}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-xl border bg-[var(--admin-card)] px-4 py-3 text-[13px] shadow-[0_12px_32px_rgba(35,27,15,0.18)]",
                item.variant === "error"
                  ? "border-[#F1C9C5] text-[#8A1E17]"
                  : item.variant === "info"
                    ? "border-[var(--admin-border)] text-[var(--admin-text)]"
                    : "border-[#DCE9DD] text-[#23572D]",
              )}
            >
              <FontAwesomeIcon icon={Icon} aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1 leading-[1.45]">{item.message}</span>
              <button
                type="button"
                onClick={() => remove(item.id)}
                aria-label="Dismiss notification"
                className="shrink-0 text-[var(--admin-muted)] transition-colors hover:text-[var(--admin-text)]"
              >
                <FontAwesomeIcon icon={faXmark} aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
