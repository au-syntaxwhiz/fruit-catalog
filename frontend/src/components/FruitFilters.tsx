import type { Filters, SortKey } from "../types/fruit";

type Props = {
  filters: Filters;
  sortKey: SortKey;
  onFilterChange: (patch: Partial<Filters>, resetOffset?: boolean) => void;
  onSortChange: (key: SortKey) => void;
  onReset: () => void;
  chips: { key: keyof Filters; label: string }[];
  onChipClear: (key: keyof Filters) => void;
};

const FruitFilters: React.FC<Props> = ({
  filters,
  sortKey,
  onFilterChange,
  onSortChange,
  onReset,
  chips,
  onChipClear,
}) => {
  return (
    <section className="filters-card">
      <div className="filters-header">
        <div>
          <p className="filters-title">Filters</p>
          <p className="filters-subtitle">Refine the fruit catalog by name, color, and season.</p>
        </div>
      </div>

      <div className="filters-grid">
        <div className="field compact">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            type="text"
            placeholder="e.g. ap for apple/grapes"
            value={filters.name}
            onChange={(e) => onFilterChange({ name: e.target.value })}
          />
          <p className="hint">Use partial names like "ap" to match "apple".</p>
        </div>

        <div className="field compact">
          <label htmlFor="color">Color</label>
          <input
            id="color"
            type="text"
            placeholder="red, green, blue…"
            value={filters.color}
            onChange={(e) => onFilterChange({ color: e.target.value })}
          />
        </div>

        <div className="field compact">
          <label htmlFor="season">In season</label>
          <select
            id="season"
            value={filters.inSeason}
            onChange={(e) => onFilterChange({ inSeason: e.target.value as Filters["inSeason"] })}
          >
            <option value="any">Any</option>
            <option value="true">In season only</option>
            <option value="false">Out of season only</option>
          </select>
        </div>

        <div className="field compact">
          <label htmlFor="sort">Sort by</label>
          <select
            id="sort"
            value={sortKey}
            onChange={(e) => onSortChange(e.target.value as SortKey)}
          >
            <option value="name-asc">Name (A–Z)</option>
            <option value="name-desc">Name (Z–A)</option>
            <option value="season-first">In season first</option>
            <option value="season-last">Out of season first</option>
          </select>
        </div>
      </div>

      <div className="filters-footer">
        <div className="fuzzy">
          <button
            type="button"
            role="switch"
            aria-checked={filters.fuzzy}
            aria-label="Toggle fuzzy search"
            onClick={() => onFilterChange({ fuzzy: !filters.fuzzy })}
            className={`switch ${filters.fuzzy ? "switch-on" : ""}`}
          >
            <span className="switch-thumb" />
          </button>
          <div>
            <p className="fuzzy-title">Fuzzy search</p>
            <p className="fuzzy-subtext">Include near matches using Postgres fuzzy search.</p>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          Reset filters
        </button>
      </div>

      {chips.length > 0 && (
        <div className="chip-row">
          {chips.map((chip) => (
            <button
              key={chip.key as string}
              type="button"
              onClick={() => onChipClear(chip.key)}
              className="chip"
              aria-label={`Clear ${chip.label}`}
            >
              <span>{chip.label}</span>
              <span className="chip-close">×</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export default FruitFilters;
