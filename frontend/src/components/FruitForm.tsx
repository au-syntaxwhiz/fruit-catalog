import type { FruitFormValues } from "../hooks/useFruitForm";

type Props = {
  values: FruitFormValues;
  onChange: (patch: Partial<FruitFormValues>) => void;
  onSubmit: () => void;
  onCancel: () => void;
  editingId: number | null;
  submitting: boolean;
};

const FruitForm: React.FC<Props> = ({
  values,
  onChange,
  onSubmit,
  onCancel,
  editingId,
  submitting,
}) => {
  return (
    <section className="crud">
      <div className="crud-row">
        <div className="field compact">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            type="text"
            placeholder="Fruit name"
            value={values.name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </div>
        <div className="field compact">
          <label htmlFor="colors">Colors (comma separated)</label>
          <input
            id="colors"
            type="text"
            placeholder="red, green"
            value={values.colors}
            onChange={(e) => onChange({ colors: e.target.value })}
          />
        </div>
        <div className="field compact">
          <label htmlFor="crud-season">In season</label>
          <select
            id="crud-season"
            value={values.inSeason}
            onChange={(e) => onChange({ inSeason: e.target.value as "true" | "false" })}
          >
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </div>
        <div className="actions">
          {editingId ? (
            <>
              <button type="button" className="btn btn-primary" onClick={onSubmit}>
                Save changes
              </button>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onSubmit} disabled={submitting}>
              {submitting ? "Adding..." : "Add fruit"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default FruitForm;
