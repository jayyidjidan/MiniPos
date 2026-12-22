import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CART_STORAGE_KEY = 'minipos_cart';

const CartContext = createContext(null);

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors.
    }
  }, [items]);

  const addItem = useCallback((product, delta = 1) => {
    if (!product || product.stock <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.qty + delta);
        if (nextQty <= 0) {
          return prev.filter((i) => i.productId !== product.id);
        }
        return prev.map((i) =>
          i.productId === product.id
            ? {
                ...i,
                name: product.name,
                price: product.price,
                stock: product.stock,
                imageUrl: product.image_url || i.imageUrl,
                qty: nextQty,
              }
            : i
        );
      }
      if (delta <= 0) return prev;
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          stock: product.stock,
          imageUrl: product.image_url || '',
          qty: Math.min(product.stock, delta),
        },
      ];
    });
  }, []);

  const updateQty = useCallback((productId, nextQty) => {
    setItems((prev) => {
      const target = prev.find((i) => i.productId === productId);
      if (!target) return prev;
      const clamped = Math.min(target.stock, Math.max(0, Math.floor(nextQty)));
      if (clamped <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      return prev.map((i) => (i.productId === productId ? { ...i, qty: clamped } : i));
    });
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const syncWithCatalog = useCallback((products) => {
    if (!Array.isArray(products) || products.length === 0) return;
    const byId = new Map(products.map((p) => [p.id, p]));
    setItems((prev) =>
      prev
        .map((item) => {
          const fresh = byId.get(item.productId);
          if (!fresh) return item;
          if (!fresh.is_active || fresh.stock <= 0) return null;
          return {
            ...item,
            name: fresh.name,
            price: fresh.price,
            stock: fresh.stock,
            imageUrl: fresh.image_url || item.imageUrl,
            qty: Math.min(item.qty, fresh.stock),
          };
        })
        .filter(Boolean)
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(() => items.reduce((sum, i) => sum + i.qty, 0), [items]);
  const totalAmount = useMemo(() => items.reduce((sum, i) => sum + i.price * i.qty, 0), [items]);

  const value = useMemo(
    () => ({
      items,
      totalItems,
      totalAmount,
      addItem,
      updateQty,
      removeItem,
      syncWithCatalog,
      clearCart,
    }),
    [items, totalItems, totalAmount, addItem, updateQty, removeItem, syncWithCatalog, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart harus digunakan di dalam CartProvider.');
  }
  return ctx;
}
