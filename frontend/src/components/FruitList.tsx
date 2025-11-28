import type { Fruit } from "../types/fruit";

type Props = {
  fruits: Fruit[];
  onEdit: (fruit: Fruit) => void;
  onDelete: (id: number) => void;
};

const FruitList: React.FC<Props> = ({ fruits, onEdit, onDelete }) => {
  return (
    <div className="grid">
      {fruits.map((fruit) => (
        <article key={fruit.name} className="card">
          <div className="card-header">
            <h2>{fruit.name}</h2>
            <span className={`pill ${fruit.in_season ? "pill-green" : "pill-gray"}`}>
              {fruit.in_season ? "In season" : "Out of season"}
            </span>
          </div>
          <div className="colors">
            {fruit.colors.map((color) => (
              <span key={color} className="badge">
                {color}
              </span>
            ))}
          </div>
          <div className="row-actions">
            <button type="button" className="link" onClick={() => onEdit(fruit)}>
              Edit
            </button>
            <button type="button" className="link danger" onClick={() => onDelete(fruit.id)}>
              Delete
            </button>
          </div>
        </article>
      ))}
    </div>
  );
};

export default FruitList;
