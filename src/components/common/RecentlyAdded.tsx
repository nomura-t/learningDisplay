import type { QAEntry } from "../../types/qa";

interface Props {
  entries: QAEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  maxItems?: number;
}

export function RecentlyAdded({
  entries,
  selectedId,
  onSelect,
  maxItems = 5,
}: Props) {
  const recent = [...entries]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, maxItems);

  if (recent.length === 0) return null;

  return (
    <div className="recently-added">
      <div className="recently-added-header">最近追加</div>
      {recent.map((entry) => (
        <button
          key={entry.id}
          className={`recently-added-item ${entry.id === selectedId ? "selected" : ""}`}
          onClick={() => onSelect(entry.id)}
          title={entry.question}
        >
          <span className="recently-added-cat">
            {entry.categoryPath.slice(-1)[0]}
          </span>
          <span className="recently-added-q">{entry.question}</span>
        </button>
      ))}
    </div>
  );
}
