import type { QAEntry } from "../../types/qa";
import type { ContentWidth } from "../../hooks/useSettings";
import { WidthToggle } from "../common/WidthToggle";
import { AiCommandBar } from "../ai/AiCommandBar";

interface Props {
  viewMode: string;
  dueCount: number;
  selectedEntry: QAEntry | null;
  allEntries: QAEntry[];
  dataFilePath: string;
  contentWidth: ContentWidth;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onNavigateToView: (mode: string) => void;
  onNavigate: (id: string) => void;
  onContentWidthChange: (w: ContentWidth) => void;
}

export function NavBar({
  viewMode, dueCount, selectedEntry, allEntries, dataFilePath,
  contentWidth, canGoBack, canGoForward,
  onGoBack, onGoForward, onNavigateToView, onNavigate, onContentWidthChange,
}: Props) {
  const isReviewActive = viewMode === "review-list" || viewMode === "review-quiz" || viewMode === "memo-detail";

  return (
    <div className="nav-bar">
      <button className="nav-btn" onClick={onGoBack} disabled={!canGoBack} title="戻る (⌘[)" aria-label="戻る">←</button>
      <button className="nav-btn" onClick={onGoForward} disabled={!canGoForward} title="進む (⌘])" aria-label="進む">→</button>
      <div className="nav-tabs">
        <button className={`nav-tab ${viewMode === "content" ? "active" : ""}`} onClick={() => onNavigateToView("content")}>
          コンテンツ
        </button>
        <button className={`nav-tab ${viewMode === "graph" ? "active" : ""}`} onClick={() => onNavigateToView("graph")}>
          学習マップ
        </button>
        <button className={`nav-tab ${isReviewActive ? "active" : ""}`} onClick={() => onNavigateToView("review-list")}>
          復習リスト
          {dueCount > 0 && <span className="nav-tab-badge">{dueCount}</span>}
        </button>
      </div>
      {viewMode === "content" && selectedEntry && (
        <span className="nav-breadcrumb">{selectedEntry.categoryPath.join(" / ")}</span>
      )}
      <WidthToggle value={contentWidth} onChange={onContentWidthChange} />
      <AiCommandBar entry={selectedEntry} allEntries={allEntries} dataFilePath={dataFilePath} onNavigate={onNavigate} />
    </div>
  );
}
