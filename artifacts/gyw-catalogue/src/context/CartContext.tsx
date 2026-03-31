import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export interface CartExtra {
  icon: string;
  name: string;
  price: string;
  description: string;
  raw: string;
}

export interface CartPackage {
  id: number;
  name: string;
  price: number;
  includedItems: string[];
}

export interface CartItem {
  listingId: number;
  listingName: string;
  sellingPrice: number;
  offerPrice: number | null;
  guests: number;
  date: string;
  duration?: string;
  tripTime?: string;
  selectedExtras: CartExtra[];
  selectedPackage: CartPackage | null;
  whatsappNumber: string;
  paymentQrUrl: string;
  paymentLink: string;
}

interface CartContextType {
  cart: CartItem | null;
  addToCart: (item: CartItem) => void;
  updateCart: (updates: Partial<CartItem>) => void;
  toggleExtra: (extra: CartExtra) => void;
  selectPackage: (pkg: CartPackage | null) => void;
  clearCart: () => void;
  extrasTotal: number;
  grandTotal: number;
}

const CartContext = createContext<CartContextType | null>(null);

const STORAGE_KEY = "gyw_cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (cart) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [cart]);

  const addToCart = (item: CartItem) => setCart(item);

  const updateCart = (updates: Partial<CartItem>) =>
    setCart(prev => (prev ? { ...prev, ...updates } : null));

  const toggleExtra = (extra: CartExtra) => {
    setCart(prev => {
      if (!prev) return prev;
      const exists = prev.selectedExtras.some(e => e.name === extra.name);
      return {
        ...prev,
        selectedExtras: exists
          ? prev.selectedExtras.filter(e => e.name !== extra.name)
          : [...prev.selectedExtras, extra],
      };
    });
  };

  const selectPackage = (pkg: CartPackage | null) => {
    setCart(prev => prev ? { ...prev, selectedPackage: pkg } : prev);
  };

  const clearCart = () => setCart(null);

  const extrasTotal = cart
    ? cart.selectedExtras.reduce((sum, e) => {
        const num = parseFloat(String(e.price ?? "").replace(/[^0-9.]/g, ""));
        return sum + (isNaN(num) ? 0 : num);
      }, 0)
    : 0;

  const grandTotal = cart ? cart.sellingPrice + extrasTotal + (cart.selectedPackage?.price ?? 0) : 0;

  return (
    <CartContext.Provider value={{ cart, addToCart, updateCart, toggleExtra, selectPackage, clearCart, extrasTotal, grandTotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
