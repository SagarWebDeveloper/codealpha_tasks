import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { wishlistService } from '../services/wishlistService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const WishlistContext = createContext(null);

const EMPTY_WISHLIST = { products: [] };

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const { error: notifyError } = useToast();
  const [wishlist, setWishlist] = useState(EMPTY_WISHLIST);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setWishlist(EMPTY_WISHLIST);
      return;
    }
    setLoading(true);
    try {
      const data = await wishlistService.get();
      setWishlist(data.wishlist);
    } catch (error) {
      notifyError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [user, notifyError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const products = useMemo(() => wishlist?.products || [], [wishlist]);

  const isInWishlist = useCallback(
    (productId) =>
      products.some((product) => {
        const id = typeof product === 'string' ? product : product?._id;
        return id === productId;
      }),
    [products]
  );

  const addToWishlist = useCallback(async (productId) => {
    const data = await wishlistService.add(productId);
    setWishlist(data.wishlist);
    return data;
  }, []);

  const removeFromWishlist = useCallback(async (productId) => {
    const data = await wishlistService.remove(productId);
    setWishlist(data.wishlist);
    return data;
  }, []);

  const toggleWishlist = useCallback(
    async (productId) => {
      if (isInWishlist(productId)) {
        return removeFromWishlist(productId);
      }
      return addToWishlist(productId);
    },
    [isInWishlist, addToWishlist, removeFromWishlist]
  );

  const value = useMemo(
    () => ({
      wishlist,
      products,
      count: products.length,
      loading,
      refresh,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
    }),
    [wishlist, products, loading, refresh, isInWishlist, addToWishlist, removeFromWishlist, toggleWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
