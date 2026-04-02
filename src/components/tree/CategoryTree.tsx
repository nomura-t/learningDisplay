import { useState, useCallback } from "react";
import type { TreeNode as TreeNodeType } from "../../types/qa";
import { countEntries } from "../../utils/treeBuilder";

// 展開状態をlocalStorageに永続化
function useExpandedState(key: string, defaultValue: boolean): [boolean, () => void] {
  const storageKey = `tree-expanded-${key}`;
  const [expanded, setExpanded] = useState(() => {
    const saved = localStorage.getItem(storageKey);
    return saved !== null ? saved === "true" : defaultValue;
  });
  const toggle = useCallback(() => {
    setExpanded(prev => {
      const next = !prev;
      localStorage.setItem(storageKey, String(next));
      return next;
    });
  }, [storageKey]);
  return [expanded, toggle];
}

interface Props {
  node: TreeNodeType;
  selectedId: string | null;
  onSelect: (id: string) => void;
  hasNote?: (id: string) => boolean;
  isNew?: (id: string) => boolean;
  depth?: number;
}

export function CategoryTree({
  node,
  selectedId,
  onSelect,
  hasNote,
  isNew,
  depth = 0,
}: Props) {
  return (
    <div className="category-tree">
      {node.children.map((child) => (
        <CategoryNode
          key={child.path.join("/")}
          node={child}
          selectedId={selectedId}
          onSelect={onSelect}
          hasNote={hasNote}
          isNew={isNew}
          depth={depth}
        />
      ))}
      {depth === 0 &&
        node.entries.map((entry) => (
          <EntryItem
            key={entry.id}
            question={entry.question}
            id={entry.id}
            selected={entry.id === selectedId}
            onSelect={onSelect}
            hasNote={hasNote?.(entry.id) ?? false}
            isNew={isNew?.(entry.id) ?? false}
            depth={depth}
          />
        ))}
    </div>
  );
}

function CategoryNode({
  node,
  selectedId,
  onSelect,
  hasNote,
  isNew,
  depth,
}: {
  node: TreeNodeType;
  selectedId: string | null;
  onSelect: (id: string) => void;
  hasNote?: (id: string) => boolean;
  isNew?: (id: string) => boolean;
  depth: number;
}) {
  const [expanded, toggle] = useExpandedState(node.path.join("/"), depth < 1);
  const count = countEntries(node);

  return (
    <div className="tree-category">
      <button
        className="tree-category-btn"
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={toggle}
        aria-expanded={expanded}
        aria-label={`${node.name}, ${count}件`}
      >
        <span className={`tree-arrow ${expanded ? "expanded" : ""}`}>
          ▶
        </span>
        <span className="tree-category-name">{node.name}</span>
        <span className="tree-count">{count}</span>
      </button>
      {expanded && (
        <div className="tree-category-children">
          {node.children.map((child) => (
            <CategoryNode
              key={child.path.join("/")}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              hasNote={hasNote}
              isNew={isNew}
              depth={depth + 1}
            />
          ))}
          {node.entries.map((entry) => (
            <EntryItem
              key={entry.id}
              question={entry.question}
              id={entry.id}
              selected={entry.id === selectedId}
              onSelect={onSelect}
              hasNote={hasNote?.(entry.id) ?? false}
              isNew={isNew?.(entry.id) ?? false}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function EntryItem({
  question,
  id,
  selected,
  onSelect,
  hasNote,
  isNew,
  depth,
}: {
  question: string;
  id: string;
  selected: boolean;
  onSelect: (id: string) => void;
  hasNote: boolean;
  isNew: boolean;
  depth: number;
}) {
  return (
    <button
      className={`tree-entry ${selected ? "selected" : ""} ${isNew ? "tree-entry-new" : ""}`}
      style={{ paddingLeft: `${depth * 16 + 28}px` }}
      onClick={() => onSelect(id)}
      title={question}
    >
      <span className="tree-entry-icon">Q</span>
      <span className="tree-entry-text">{question}</span>
      {isNew && <span className="tree-entry-new-badge">NEW</span>}
      {hasNote && <span className="tree-entry-note" title="メモあり">M</span>}
    </button>
  );
}
