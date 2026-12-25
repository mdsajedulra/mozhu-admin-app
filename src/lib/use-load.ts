import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

/** Load data when the screen opens or comes back into view; refresh() for pull-to-refresh. */
export function useLoad<T>(fn: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async (mode: 'load' | 'refresh' | 'quiet') => {
    if (mode === 'refresh') setRefreshing(true);
    if (mode === 'load') setLoading(true);
    try {
      const d = await fnRef.current();
      setData(d);
      setError('');
    } catch (e: any) {
      setError(e?.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      run(first.current ? 'load' : 'quiet');
      first.current = false;
    }, [run]),
  );

  return { data, setData, error, loading, refreshing, refresh: () => run('refresh'), reload: () => run('load') };
}
