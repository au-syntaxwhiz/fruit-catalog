import { useEffect, useState } from "react";
import type { Filters, Fruit, FruitResponse } from "../types/fruit";
import { buildQueryString } from "../utils/query";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export const useFruitData = (filters: Filters) => {
  const [fruits, setFruits] = useState<Fruit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const fetchFruit = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_BASE}/fruit${buildQueryString(filters)}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const payload: FruitResponse = await response.json();
        setFruits(payload.value ?? []);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unknown error");
        setFruits([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchFruit();
    return () => controller.abort();
  }, [filters]);

  return { fruits, loading, error, setFruits, setError };
};
