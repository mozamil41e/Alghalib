import { useCallback, useEffect, useRef, useState } from 'react';
import { cache } from '../services/cache.js';

/**
 * يحمّل بيانات ويعيد { data, error, loading, reload, setData }.
 * deps تعيد التحميل عند تغيّرها، والرد القديم يُهمل إن وصل بعد طلب أحدث.
 * مع cacheKey: آخر نسخة محفوظة تظهر فوراً، والطلب يحدّثها في الخلفية.
 */
export function useAsync(fn, deps = [], { cacheKey } = {}) {
  const [state, setState] = useState(() => ({ data: cacheKey ? cache.get(cacheKey) : undefined, error: null, loading: true }));
  const requestId = useRef(0);

  const run = useCallback(() => {
    const id = ++requestId.current;
    setState(s => ({ data: cacheKey ? cache.get(cacheKey) : s.data, error: null, loading: true }));
    return fn().then(
      data => {
        if (id !== requestId.current) return;
        if (cacheKey) cache.set(cacheKey, data);
        setState({ data, error: null, loading: false });
      },
      error => id === requestId.current && setState(s => ({ ...s, error, loading: false }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  const setData = useCallback(
    update => {
      setState(s => {
        const data = typeof update === 'function' ? update(s.data) : update;
        if (cacheKey) cache.set(cacheKey, data);
        return { ...s, data };
      });
    },
    [cacheKey]
  );

  return { ...state, reload: run, setData };
}
