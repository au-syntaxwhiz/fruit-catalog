export type Fruit = {
  id: number;
  name: string;
  colors: string[];
  in_season: boolean;
};

export type FruitResponse = {
  value: Fruit[] | null;
};

export type Filters = {
  name: string;
  color: string;
  inSeason: "any" | "true" | "false";
  limit: number;
  offset: number;
  sortBy: "name" | "in_season";
  sortDir: "asc" | "desc";
  fuzzy: boolean;
};

export type SortKey = "name-asc" | "name-desc" | "season-first" | "season-last";
