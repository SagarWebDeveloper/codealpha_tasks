import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api.js';

export const useInfiniteList = (fetcher, deps = []) => {
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const requestRef = useRef(0);

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (nextPage, replace = false) => {
    setLoading(true);
    setError('');
    const requestId = ++requestRef.current;
    try {
      const data = await fetcherRef.current(nextPage);
      if (requestId !== requestRef.current) return;
      const nextItems = data.items || [];
      setItems((previous) => (replace ? nextItems : [...previous, ...nextItems]));
      setHasMore(Boolean(data.hasMore));
      setPage(nextPage);
    } catch (err) {
      if (requestId === requestRef.current) {
        setError(getErrorMessage(err));
        if (replace) setItems([]);
      }
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
        setInitialLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    requestRef.current += 1;
    const requestId = requestRef.current;
    setItems([]);
    setHasMore(true);
    setInitialLoading(true);
    setError('');

    fetcherRef
      .current(1)
      .then((data) => {
        if (!active || requestId !== requestRef.current) return;
        setItems(data.items || []);
        setHasMore(Boolean(data.hasMore));
        setPage(1);
      })
      .catch((err) => {
        if (active && requestId === requestRef.current) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active && requestId === requestRef.current) setInitialLoading(false);
      });

    return () => {
      active = false;
      requestRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const loadMore = useCallback(() => {
    if (loading || initialLoading || !hasMore) return;
    load(page + 1);
  }, [loading, initialLoading, hasMore, page, load]);

  const refresh = useCallback(() => {
    setInitialLoading(true);
    return load(1, true);
  }, [load]);

  return {
    items,
    setItems,
    page,
    hasMore,
    loading,
    initialLoading,
    error,
    loadMore,
    refresh,
  };
};
