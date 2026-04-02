import { useState, useRef, useCallback, useEffect } from "react";
import type { QAEntry } from "../../types/qa";
import type { RecallEntry } from "../../utils/recallStorage";
import {
  formatDateJa,
  formatRelativeDateJa,
  REVIEW_INTERVALS,
} from "../../utils/recallStorage";
import "./ActiveRecallPanel.css";

interface ActiveRecallPanelProps {
  entryId: string;
  recall: RecallEntry | null;
  allEntries: QAEntry[];
  onSave: (entryId: string, content: string, allEntries: QAEntry[]) => void;
  onNavigate: (id: string) => void;
}

export function ActiveRecallPanel({
  entryId,
  recall,
  allEntries,
  onSave,
  onNavigate,
}: ActiveRecallPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [inputText, setInputText] = useState("");
  const [panelHeight, setPanelHeight] = useState(250);
  const [isResizing, setIsResizing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const startY = useRef(0);
  const startHeight = useRef(0);

  // Reset input when entry changes
  useEffect(() => {
    setInputText("");
  }, [entryId]);

  const handleSave = useCallback(() => {
    if (!inputText.trim()) return;
    onSave(entryId, inputText.trim(), allEntries);
    setInputText("");
  }, [entryId, inputText, allEntries, onSave]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleSave();
      }
    },
    [handleSave]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsResizing(true);
      startY.current = e.clientY;
      startHeight.current = panelHeight;
    },
    [panelHeight]
  );

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const delta = startY.current - e.clientY;
      const maxHeight = window.innerHeight * 0.5;
      const newHeight = Math.max(150, Math.min(maxHeight, startHeight.current + delta));
      setPanelHeight(newHeight);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  const outputs = recall?.outputs ?? [];
  const nextReview = recall?.nextReviewDate;
  const intervalIndex = recall?.intervalIndex ?? 0;
  const currentInterval = REVIEW_INTERVALS[Math.min(intervalIndex, REVIEW_INTERVALS.length - 1)];

  // Collect all referenced entries from all outputs
  const referencedEntryIds = new Set<string>();
  for (const output of outputs) {
    for (const refId of output.referencedEntryIds) {
      if (refId !== entryId) {
        referencedEntryIds.add(refId);
      }
    }
  }
  const referencedEntries = allEntries.filter((e) =>
    referencedEntryIds.has(e.id)
  );

  return (
    <div
      ref={panelRef}
      className={`recall-panel ${collapsed ? "recall-panel-collapsed" : ""}`}
      style={collapsed ? undefined : { height: panelHeight }}
    >
      <div
        className={`recall-resize-handle ${isResizing ? "active" : ""}`}
        onMouseDown={handleMouseDown}
      />
      <button
        className="recall-panel-header"
        onClick={() => setCollapsed((c) => !c)}
      >
        <span className={`recall-panel-arrow ${collapsed ? "" : "expanded"}`}>
          &#x25B6;
        </span>
        <span className="recall-panel-title">能動想起</span>
        {outputs.length > 0 && (
          <span className="recall-output-count">{outputs.length}件</span>
        )}
        {nextReview && (
          <span className="recall-next-review">
            次回: {formatRelativeDateJa(nextReview)}（{currentInterval}日間隔）
          </span>
        )}
      </button>

      {!collapsed && (
        <div className="recall-panel-body">
          <div className="recall-input-section">
            <textarea
              ref={textareaRef}
              className="recall-textarea"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="この内容について、自分の言葉で説明してみましょう...&#10;(Cmd+Enter で保存)"
            />
            <div className="recall-input-actions">
              <button
                className="recall-save-btn"
                onClick={handleSave}
                disabled={!inputText.trim()}
              >
                保存
              </button>
            </div>
          </div>

          {referencedEntries.length > 0 && (
            <div className="recall-references">
              <div className="recall-section-label">関連コンテンツ</div>
              <div className="recall-reference-chips">
                {referencedEntries.map((entry) => (
                  <button
                    key={entry.id}
                    className="recall-reference-chip"
                    onClick={() => onNavigate(entry.id)}
                    title={entry.question}
                  >
                    {entry.question.length > 30
                      ? entry.question.slice(0, 30) + "..."
                      : entry.question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {outputs.length > 0 && (
            <div className="recall-history">
              <div className="recall-section-label">
                過去の想起記録（{outputs.length}件）
              </div>
              <div className="recall-history-list">
                {[...outputs].reverse().map((output) => (
                  <div key={output.id} className="recall-history-item">
                    <div className="recall-history-date">
                      {formatDateJa(output.createdAt)}
                    </div>
                    <div className="recall-history-content">
                      {output.content}
                    </div>
                    {output.referencedEntryIds.length > 0 && (
                      <div className="recall-history-refs">
                        {output.referencedEntryIds
                          .map((refId) =>
                            allEntries.find((e) => e.id === refId)
                          )
                          .filter(Boolean)
                          .map((refEntry) => (
                            <button
                              key={refEntry!.id}
                              className="recall-history-ref-chip"
                              onClick={() => onNavigate(refEntry!.id)}
                            >
                              {refEntry!.question.length > 20
                                ? refEntry!.question.slice(0, 20) + "..."
                                : refEntry!.question}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
