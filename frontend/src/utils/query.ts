import type { Filters } from "../types/fruit";

export const buildQueryString = (filters: Filters): string => {
  const params = new URLSearchParams();

  if (filters.color.trim()) params.set("color", filters.color.trim());
  if (filters.name.trim()) params.set("name", filters.name.trim());
  if (filters.inSeason !== "any") params.set("in_season", filters.inSeason);
  params.set("limit", String(filters.limit));
  params.set("offset", String(filters.offset));
  params.set("sort_by", filters.sortBy);
  params.set("sort_dir", filters.sortDir);
  if (filters.fuzzy) params.set("fuzzy", "true");

  const query = params.toString();
  return query ? `?${query}` : "";
};

export const syncQueryString = (filters: Filters) => {
  const query = buildQueryString(filters);
  const newUrl = query ? `${window.location.pathname}${query}` : window.location.pathname;
  window.history.replaceState({}, "", newUrl);
};
