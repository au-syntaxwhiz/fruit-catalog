import { useEffect, useMemo, useState } from "react";
import type { Filters, SortKey } from "../types/fruit";
import { syncQueryString } from "../utils/query";

const parseInitialFilters = (): Filters => {
  const params = new URLSearchParams(window.location.search);
  const rawSeason = params.get("in_season");
  const parsedSeason = rawSeason === "true" || rawSeason === "false" ? rawSeason : "any";
  const limitParam = parseInt(params.get("limit") ?? "20", 10);
  const offsetParam = parseInt(params.get("offset") ?? "0", 10);
  const sortByParam = (params.get("sort_by") as Filters["sortBy"]) || "name";
  const sortDirParam = (params.get("sort_dir") as Filters["sortDir"]) || "asc";
  const fuzzyParam = params.get("fuzzy") === "true";

  return {
    name: params.get("name") ?? "",
    color: params.get("color") ?? "",
    inSeason: parsedSeason,
    limit: Number.isNaN(limitParam) ? 20 : limitParam,
    offset: Number.isNaN(offsetParam) ? 0 : offsetParam,
    sortBy: sortByParam,
    sortDir: sortDirParam,
    fuzzy: fuzzyParam,
  };
};

export const useFruitFilters = () => {
  const [filters, setFilters] = useState<Filters>(() => parseInitialFilters());
  const [debouncedFilters, setDebouncedFilters] = useState<Filters>(() => parseInitialFilters());

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedFilters(filters), 300);
    return () => window.clearTimeout(handle);
  }, [filters]);

  useEffect(() => {
    syncQueryString(filters);
  }, [filters]);

  const applyFilters = (patch: Partial<Filters>, resetOffset: boolean = true) => {
    setFilters((prev) => ({
      ...prev,
      ...patch,
      ...(resetOffset ? { offset: 0 } : {}),
    }));
  };

  const sortKey: SortKey = useMemo(() => {
    if (filters.sortBy === "name" && filters.sortDir === "asc") return "name-asc";
    if (filters.sortBy === "name" && filters.sortDir === "desc") return "name-desc";
    if (filters.sortBy === "in_season" && filters.sortDir === "desc") return "season-first";
    return "season-last";
  }, [filters.sortBy, filters.sortDir]);

  const handleSortChange = (value: SortKey) => {
    if (value === "name-asc") return applyFilters({ sortBy: "name", sortDir: "asc" });
    if (value === "name-desc") return applyFilters({ sortBy: "name", sortDir: "desc" });
    if (value === "season-first") return applyFilters({ sortBy: "in_season", sortDir: "desc" });
    return applyFilters({ sortBy: "in_season", sortDir: "asc" });
  };

  const resetFilters = () =>
    applyFilters({
      name: "",
      color: "",
      inSeason: "any",
      sortBy: "name",
      sortDir: "asc",
      fuzzy: false,
      offset: 0,
    });

  const activeChips = [
    filters.name ? { key: "name", label: `Name: ${filters.name}` } : null,
    filters.color ? { key: "color", label: `Color: ${filters.color}` } : null,
    filters.inSeason !== "any"
      ? {
          key: "inSeason",
          label: filters.inSeason === "true" ? "In season only" : "Out of season only",
        }
      : null,
    filters.fuzzy ? { key: "fuzzy", label: "Fuzzy search" } : null,
  ].filter(Boolean) as { key: keyof Filters; label: string }[];

  const clearChip = (key: keyof Filters) => {
    if (key === "name" || key === "color") return applyFilters({ [key]: "" } as Partial<Filters>);
    if (key === "inSeason") return applyFilters({ inSeason: "any" });
    if (key === "fuzzy") return applyFilters({ fuzzy: false });
  };

  return {
    filters,
    debouncedFilters,
    applyFilters,
    resetFilters,
    sortKey,
    handleSortChange,
    activeChips,
    clearChip,
  };
};
