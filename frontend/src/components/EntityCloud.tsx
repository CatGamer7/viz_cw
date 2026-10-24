import type { WordEntity } from "../types";

export default function EntityCloud({ entities }: { entities: WordEntity[] }) {
  if (entities.length === 0) return null;
  return (
    <div className="entity-cloud my-2">
      <div className="text-body-secondary small mb-1">Entities</div>
      <div className="cloud-container">
        {entities.map((e) => {
          const size = 0.85 + e.weight * 1.5;
          const opacity = 0.55 + e.weight * 0.45;
          return (
            <span
              key={e.name}
              className="cloud-word"
              title={e.name}
              style={{ fontSize: `${size}rem`, opacity }}
            >
              {e.name}
            </span>
          );
        })}
      </div>
    </div>
  );
}