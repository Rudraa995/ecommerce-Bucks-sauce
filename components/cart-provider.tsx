"use client";



import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { useAuth } from "@/components/auth-provider";

export type CartProduct = {
  id: string;
  name: string;
  image: string;
  price: number;
};

export type CartItem = CartProduct & { quantity: number };

type CartContextValue = {
  items: CartItem[];
  isOpen: boolean;
  hydrated: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: CartProduct, quantity?: number) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  totalQuantity: number;
  isEmpty: boolean;
  addedName: string | null;
  clearAdded: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "bucks-cart";

function parseStoredItems(raw: string | null): CartItem[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as CartItem[];
  } catch {
    // Ignore malformed storage values.
  }
  return null;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [addedName, setAddedName] = useState<string | null>(null);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { user } = useAuth();
  const dbSyncRef = useRef(false);
  const syncUserIdRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const parsed = parseStoredItems(window.localStorage.getItem(STORAGE_KEY));
      if (parsed) setItems(parsed);
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  // Sync cart with the database for signed-in users.
  useEffect(() => {
    // Never carry sync state across accounts.
    dbSyncRef.current = false;
    syncUserIdRef.current = null;
    if (!user || !hydrated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/cart");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const remote = Array.isArray(data.items) ? data.items : [];
        if (remote.length > 0) {
          setItems(remote);
        } else if (items.length > 0) {
          await fetch("/api/cart", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items }),
          });
        }
        if (cancelled) return;
        syncUserIdRef.current = user.id;
        dbSyncRef.current = true;
      } catch {
        // ignore network errors; localStorage remains source of truth
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, hydrated]);

  useEffect(() => {
    if (
      !user ||
      !hydrated ||
      !dbSyncRef.current ||
      syncUserIdRef.current !== user.id
    ) {
      return;
    }
    const handle = setTimeout(() => {
      fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      }).catch(() => {});
    }, 400);
    return () => clearTimeout(handle);
  }, [items, user, hydrated]);

  // Keep open tabs in sync (for example, checkout opened in a new tab while
  // items are still being added or adjusted in the original tab).
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === null) {
        setItems([]);
        return;
      }
      const parsed = parseStoredItems(event.newValue);
      if (parsed) setItems(parsed);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((product: CartProduct, quantity: number = 1) => {
    const qty = Math.max(1, quantity);
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: i.quantity + qty } : i,
        );
      }
      return [...prev, { ...product, quantity: qty }];
    });
    setAddedName(product.name);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAddedName(null), 2500);
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, quantity: Math.max(1, quantity) } : i,
      ),
    );
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items],
  );

  const clearAdded = useCallback(() => {
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    setAddedName(null);
  }, []);

  const value: CartContextValue = {
    items,
    isOpen,
    hydrated,
    openCart,
    closeCart,
    addItem,
    removeItem,
    setQuantity,
    totalQuantity,
    isEmpty: items.length === 0,
    addedName,
    clearAdded,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}