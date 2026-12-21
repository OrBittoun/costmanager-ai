import { useEffect, useRef, useState } from 'react';

export default function useNearViewport(rootMargin = '320px 0px') {
  const ref = useRef(null);
  const [isNearViewport, setIsNearViewport] = useState(
    () => !('IntersectionObserver' in window),
  );

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }

    if (!('IntersectionObserver' in window)) {
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsNearViewport(true);
        observer.disconnect();
      }
    }, { rootMargin });

    observer.observe(element);
    return () => observer.disconnect();
  }, [rootMargin]);

  return [ref, isNearViewport];
}
