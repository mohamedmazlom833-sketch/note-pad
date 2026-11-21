"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "./api";

type QueryState<T> = {
  data: T | null;
  loading: boolean;
  error: unknown;
  refresh: () => void;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
};

export function useApiQuery<T>(url: string | null): QueryState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(url));
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);
  const firstLoad = useRef(true);

  useEffect(() => {
    if (!url) {
      setLoading(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    firstLoad.current = false;

    apiFetch<T>(url, { signal: controller.signal })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((caught) => {
        if (!active) return;
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [url, version]);

  const refresh = useCallback(() => setVersion((current) => current + 1), []);

  return { data, loading, error, refresh, setData };
}

export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
