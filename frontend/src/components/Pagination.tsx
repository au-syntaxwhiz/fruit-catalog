type Props = {
  currentPage: number;
  hasNextPage: boolean;
  onFirst: () => void;
  onPrev: () => void;
  onNext: () => void;
  limit: number;
  onLimitChange: (n: number) => void;
};

const Pagination: React.FC<Props> = ({
  currentPage,
  hasNextPage,
  onFirst,
  onPrev,
  onNext,
  limit,
  onLimitChange,
}) => (
  <div className="pagination">
    <div className="pager-controls">
      <button type="button" className="btn btn-secondary" onClick={onFirst} disabled={currentPage === 1}>
        « First
      </button>
      <button type="button" className="btn btn-secondary" onClick={onPrev} disabled={currentPage === 1}>
        ‹ Prev
      </button>
      <span className="page-indicator">Page {currentPage}</span>
      <button type="button" className="btn btn-secondary" onClick={onNext} disabled={!hasNextPage}>
        Next ›
      </button>
    </div>
    <div className="field compact">
      <label htmlFor="limit">Items per page</label>
      <select
        id="limit"
        value={limit}
        onChange={(e) => onLimitChange(Number(e.target.value))}
      >
        {[6, 12, 20, 30, 50].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  </div>
);

export default Pagination;
