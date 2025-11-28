import { useState } from "react";
import "./App.css";

import FruitFilters from "./components/FruitFilters";
import FruitForm from "./components/FruitForm";
import FruitList from "./components/FruitList";
import Pagination from "./components/Pagination";
import Toast from "./components/Toast";
import { useFruitData } from "./hooks/useFruitData";
import { useFruitFilters } from "./hooks/useFruitFilters";
import { useFruitForm } from "./hooks/useFruitForm";
import type { Fruit } from "./types/fruit";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

function App() {
  const {
    filters,
    debouncedFilters,
    applyFilters,
    resetFilters,
    sortKey,
    handleSortChange,
    activeChips,
    clearChip,
  } = useFruitFilters();

  const { fruits, loading, error, setFruits, setError } = useFruitData(debouncedFilters);
  const { formValues, setFormValues, parseColors, validateForm, resetForm } = useFruitForm();

  const [toast, setToast] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  };

  const setPage = (page: number) => {
    const newOffset = Math.max(0, (page - 1) * filters.limit);
    applyFilters({ offset: newOffset }, false);
  };

  const setLimit = (n: number) => applyFilters({ limit: n, offset: 0 });

  const currentPage = Math.floor(filters.offset / filters.limit) + 1;
  const hasNextPage = fruits.length === filters.limit;

  const submitCreate = async () => {
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setCreating(true);
    const payload = {
      name: formValues.name.trim(),
      colors: parseColors(formValues.colors),
      in_season: formValues.inSeason === "true",
    };
    try {
      const res = await fetch(`${API_BASE}/fruit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        const msg = (detail as { detail?: string }).detail ?? `Create failed (${res.status})`;
        throw new Error(msg);
      }
      const created: Fruit = await res.json();
      setFruits((prev) => [...prev, created]);
      resetForm();
      showToast("Fruit added");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create fruit");
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (fruit: Fruit) => {
    setEditingId(fruit.id);
    setFormValues({
      name: fruit.name,
      colors: fruit.colors.join(", "),
      inSeason: fruit.in_season ? "true" : "false",
    });
  };

  const submitEdit = async () => {
    if (editingId === null) return;
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    const payload = {
      name: formValues.name.trim(),
      colors: parseColors(formValues.colors),
      in_season: formValues.inSeason === "true",
    };
    try {
      const res = await fetch(`${API_BASE}/fruit/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        const msg = (detail as { detail?: string }).detail ?? `Update failed (${res.status})`;
        throw new Error(msg);
      }
      const updated: Fruit = await res.json();
      setFruits((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
      setEditingId(null);
      resetForm();
      showToast("Fruit updated");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update fruit");
    }
  };

  const deleteFruit = async (id: number) => {
    const previous = fruits;
    setFruits((prev) => prev.filter((f) => f.id !== id));
    try {
      const res = await fetch(`${API_BASE}/fruit/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      showToast("Fruit deleted");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete fruit");
      setFruits(previous);
    }
  };

  return (
    <div className="page">
      <header className="header">
        <div>
          <p className="eyebrow">SmartRent Fruit Finder</p>
          <h1>Fruit catalog</h1>
          <p className="subhead">
            Filter by color, season, or partial name. Results mirror the query string so you
            can share the URL.
          </p>
        </div>
      </header>

      <FruitFilters
        filters={filters}
        sortKey={sortKey}
        onFilterChange={applyFilters}
        onSortChange={handleSortChange}
        onReset={resetFilters}
        chips={activeChips}
        onChipClear={clearChip}
      />

      <FruitForm
        values={formValues}
        onChange={(patch) => setFormValues((prev) => ({ ...prev, ...patch }))}
        onSubmit={editingId ? submitEdit : submitCreate}
        onCancel={() => {
          setEditingId(null);
          resetForm();
        }}
        editingId={editingId}
        submitting={creating}
      />

      {toast && <Toast message={toast} />}

      <Pagination
        currentPage={currentPage}
        hasNextPage={hasNextPage}
        onFirst={() => setPage(1)}
        onPrev={() => setPage(Math.max(1, currentPage - 1))}
        onNext={() => hasNextPage && setPage(currentPage + 1)}
        limit={filters.limit}
        onLimitChange={(n) => setLimit(n)}
      />

      <section className="results">
        {loading && (
          <div className="skeleton-grid">
            {[...Array(6)].map((_, idx) => (
              <div key={idx} className="skeleton-card" />
            ))}
          </div>
        )}
        {error && <div className="status error">Error: {error}</div>}
        {!loading && !error && fruits.length === 0 && (
          <div className="status">No fruit matched your filters.</div>
        )}

        {!loading && !error && fruits.length > 0 && (
          <FruitList fruits={fruits} onEdit={startEdit} onDelete={deleteFruit} />
        )}
      </section>
    </div>
  );
}

export default App;
