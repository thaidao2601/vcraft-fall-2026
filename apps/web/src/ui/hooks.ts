import { useEffect, useState } from 'react';
import { api } from '../http';
import { useAuth } from '../features/identity/Auth';

export function useResource<T>(path: string | null) {
  const { actor } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setData(null);
    setError(null);
    if (!path) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api<T>(path, { signal: abort.signal })
      .then((value) => {
        if (!abort.signal.aborted) setData(value);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [path, actor?.id, revision]);
  return { data, error, loading, reload: () => setRevision((n) => n + 1) };
}
