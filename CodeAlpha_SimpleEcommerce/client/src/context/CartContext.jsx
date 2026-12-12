import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { cartService } from '../services/cartService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  shipping: 0,
  total: 0,
  itemCount: 0,
  freeShippingThreshold: 999,
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const { error: notifyError } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const data = await cartService.get();
      setCart(data.cart);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [user, notifyError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addToCart = useCallback(async (productId, quantity = 1) => {
    const data = await cartService.add({ productId, quantity });
    setCart(data.cart);
    return data;
  }, []);

  const updateQuantity = useCallback(async (productId, quantity) => {
    const data = await cartService.update(productId, quantity);
    setCart(data.cart);
    return data;
  }, []);

  const removeItem = useCallback(async (productId) => {
    const data = await cartService.remove(productId);
    setCart(data.cart);
    return data;
  }, []);

  const clearCart = useCallback(async () => {
    const data = await cartService.clear();
    setCart(data.cart);
    return data;
  }, []);

  const value = useMemo(
    () => ({
      cart,
      itemCount: cart.itemCount || 0,
      loading,
      refresh,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [cart, loading, refresh, addToCart, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
