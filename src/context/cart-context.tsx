"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { getEffectiveUnitPrice } from "@/lib/utils";

export interface CartItem {
  id: string; // generated unique key: `${productId}_${size}_${color}`
  productId: string;
  sku: string;
  name: string;
  price: number;
  salePrice?: number | null;
  image: string;
  size?: string;
  color?: string;
  quantity: number;
  availableStock: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id">, options?: { openDrawer?: boolean }) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  subtotal: number;
  totalItems: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "toyque_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(CART_STORAGE_KEY);
        if (saved) {
          setItems(JSON.parse(saved));
        }
      } catch {
        // ignore
      } finally {
        setIsLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync to localStorage
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      } catch {
        // ignore
      }
    }
  }, [items, isLoaded]);

  const addItem = (item: Omit<CartItem, "id">, options?: { openDrawer?: boolean }) => {
    const id = `${item.productId}_${item.size || "std"}_${item.color || "std"}`;

    setItems((prev) => {
      const existing = prev.find((i) => i.id === id);
      if (existing) {
        const newQty = Math.min(existing.quantity + item.quantity, item.availableStock);
        if (newQty === existing.quantity) {
          toast.info(`Maximum available stock reached for ${item.name}`);
          return prev;
        }
        toast.success(`Updated "${item.name}" quantity in your shopping bag.`);
        return prev.map((i) => (i.id === id ? { ...i, quantity: newQty } : i));
      } else {
        toast.success(`Added "${item.name}" to your shopping bag.`);
        return [...prev, { ...item, id }];
      }
    });

    if (options?.openDrawer !== false) {
      setIsCartOpen(true);
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    toast.info("Item removed from shopping bag.");
  };

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            if (nextQty > item.availableStock) {
              toast.info(`Only ${item.availableStock} item(s) in stock.`);
              return item;
            }
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const subtotal = items.reduce((acc, item) => {
    const activePrice = getEffectiveUnitPrice(item.price, item.salePrice);
    return acc + activePrice * item.quantity;
  }, 0);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        subtotal,
        totalItems,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}

