import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * يحمّل بيانات ويعيد { data, error, loading, reload, setData }.
 * deps تعيد التحميل عند تغيّرها، والرد القديم يُهمل إن وصل بعد طلب أحدث.
 */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true });
  const requestId = useRef(0);

  const run = useCallback(() => {
    const id = ++requestId.current;
    setState(s => ({ ...s, loading: true, error: null }));
    return fn().then(
      data => id === requestId.current && setState({ data, error: null, loading: false }),
      error => id === requestId.current && setState(s => ({ ...s, error, loading: false }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  const setData = useCallback(update => {
    setState(s => ({ ...s, data: typeof update === 'function' ? update(s.data) : update }));
  }, []);

  return { ...state, reload: run, setData };
}
