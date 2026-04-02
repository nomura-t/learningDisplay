import { useCallback } from "react";
import type { QAEntry, TreeNode } from "../../types/qa";
import { CategoryTree } from "../tree/CategoryTree";
import { SearchBar } from "../common/SearchBar";
import { ThemeToggle } from "../common/ThemeToggle";
import { RecentlyAdded } from "../common/RecentlyAdded";

interface Props {
  entries: QAEntry[];
  displayTree: TreeNode;
  currentId: string | null;
  viewMode: string;
  theme: "light" | "dark";
  dueCount: number;
  newIds: Set<string>;
  onToggleTheme: () => void;
  onNavigate: (id: string) => void;
  onNavigateToView: (mode: string) => void;
  hasNote: (id: string) => boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export function Sidebar({
  entries, displayTree, currentId, viewMode, theme, dueCount, newIds,
  onToggleTheme, onNavigate, onNavigateToView, hasNote, searchQuery, onSearchChange,
}: Props) {
  const isNew = useCallback((id: string) => newIds.has(id), [newIds]);
  const isReviewActive = viewMode === "review-list" || viewMode === "review-quiz" || viewMode === "memo-detail";

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2 className="sidebar-title">Learning Display</h2>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <SearchBar
        value={searchQuery}
        onChange={onSearchChange}
        entries={entries}
        onSelect={(id) => { onNavigate(id); onSearchChange(""); }}
      />
      {newIds.size > 0 && (
        <RecentlyAdded
          entries={entries.filter((e) => newIds.has(e.id))}
          selectedId={currentId}
          onSelect={onNavigate}
        />
      )}
      <div className="sidebar-tree">
        <CategoryTree
          node={displayTree}
          selectedId={currentId}
          onSelect={onNavigate}
          hasNote={hasNote}
          isNew={isNew}
        />
      </div>
      <div className="sidebar-footer">
        <button
          className={`view-mode-btn ${isReviewActive ? "active" : ""}`}
          onClick={() => onNavigateToView("review-list")}
          title="復習リスト"
        >
          <span className="view-mode-icon">&#x1F4D6;</span>復習リスト
          {dueCount > 0 && <span className="review-badge">{dueCount}</span>}
        </button>
        <button
          className={`view-mode-btn ${viewMode === "graph" ? "active" : ""}`}
          onClick={() => onNavigateToView("graph")}
          title="学習マップ"
        >
          <span className="view-mode-icon">&#x25C8;</span>学習マップ
        </button>
      </div>
    </aside>
  );
}
