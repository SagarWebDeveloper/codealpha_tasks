import { useEffect, useRef } from 'react';

export const useInfiniteScroll = (onIntersect, enabled = true) => {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onIntersect();
      },
      { rootMargin: '320px 0px' },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [onIntersect, enabled]);

  return ref;
};
