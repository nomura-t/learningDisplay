import { useState, useCallback } from "react";
import type { QAEntry } from "../../types/qa";
import type { ActiveRecallMemo as MemoType } from "../../utils/activeRecallStorage";
import { formatDateShort } from "../../utils/activeRecallStorage";
import "./ActiveRecallMemo.css";

interface Props {
  allEntries: QAEntry[];
  memos: MemoType[];
  onSubmitMemo: (content: string, allEntries: QAEntry[]) => Promise<{ success: boolean; memoId: string }>;
  onNavigate: (id: string) => void;
  onStartReview: (memoId: string) => void;
}

export function ActiveRecallMemoPanel({
  allEntries,
  memos,
  onSubmitMemo,
  onNavigate,
  onStartReview,
}: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{ success: boolean; memo?: MemoType } | null>(null);

  const handleSubmit = useCallback(async () => {
    if (!draft.trim() || submitting) return;
    setSubmitting(true);
    setLastResult(null);
    const result = await onSubmitMemo(draft.trim(), allEntries);
    setSubmitting(false);
    setDraft("");
    // 結果を表示するため少し待つ
    setTimeout(() => {
      const memo = memos.find((m) => m.id === result.memoId);
      setLastResult({ success: result.success, memo: memo ?? undefined });
    }, 500);
  }, [draft, submitting, onSubmitMemo, allEntries, memos]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  // 最近のメモ（最新5件）
  const recentMemos = [...memos]
    .filter((m) => m.analyzed)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="ar-memo-panel">
      <button
        className="ar-memo-header"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="ar-memo-title">能動想起メモ</span>
        <span className={`ar-memo-arrow ${isOpen ? "open" : ""}`}>▶</span>
      </button>

      {isOpen && (
        <div className="ar-memo-body">
          <div className="ar-memo-input-area">
            <textarea
              className="ar-memo-textarea"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="学んだことを自分の言葉で書いてください...&#10;⌘+Enter で送信 → Claude が分析・質問を生成します"
              rows={4}
              disabled={submitting}
            />
            <button
              className="ar-memo-submit"
              onClick={handleSubmit}
              disabled={submitting || !draft.trim()}
            >
              {submitting ? "分析中..." : "送信して分析"}
            </button>
          </div>

          {submitting && (
            <div className="ar-memo-status analyzing">
              <div className="ar-memo-spinner" />
              Claude Code がメモを分析中...関連ページの紐付けと質問の生成をしています
            </div>
          )}

          {lastResult && lastResult.memo && (
            <div className="ar-memo-result">
              <div className="ar-memo-result-title">
                分析完了
              </div>
              {lastResult.memo.relatedEntryIds.length > 0 && (
                <div className="ar-memo-result-section">
                  <span className="ar-memo-result-label">関連ページ:</span>
                  <div className="ar-memo-related-links">
                    {lastResult.memo.relatedEntryIds.map((eid) => {
                      const e = allEntries.find((x) => x.id === eid);
                      return e ? (
                        <button
                          key={eid}
                          className="ar-memo-related-link"
                          onClick={() => onNavigate(eid)}
                        >
                          {e.question}
                        </button>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
              {lastResult.memo.questions.length > 0 && (
                <div className="ar-memo-result-section">
                  <span className="ar-memo-result-label">
                    生成された質問 ({lastResult.memo.questions.length}問):
                  </span>
                  <ul className="ar-memo-questions-preview">
                    {lastResult.memo.questions.map((q) => (
                      <li key={q.id}>{q.question}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="ar-memo-result-schedule">
                次回復習: {formatDateShort(lastResult.memo.nextReviewDate)}
              </div>
            </div>
          )}

          {recentMemos.length > 0 && (
            <div className="ar-memo-history">
              <h4 className="ar-memo-history-title">過去のメモ</h4>
              {recentMemos.map((memo) => (
                <div key={memo.id} className="ar-memo-history-item">
                  <div className="ar-memo-history-header">
                    <span className="ar-memo-history-date">
                      {formatDateShort(memo.createdAt)}
                    </span>
                    <span className="ar-memo-history-stats">
                      Q{memo.questions.length} / 復習{memo.reviews.length}回
                    </span>
                    {new Date(memo.nextReviewDate) <= new Date() && (
                      <button
                        className="ar-memo-review-btn"
                        onClick={() => onStartReview(memo.id)}
                      >
                        復習する
                      </button>
                    )}
                  </div>
                  <p className="ar-memo-history-content">
                    {memo.content.slice(0, 100)}
                    {memo.content.length > 100 ? "…" : ""}
                  </p>
                  {memo.relatedEntryIds.length > 0 && (
                    <div className="ar-memo-history-links">
                      {memo.relatedEntryIds.map((eid) => {
                        const e = allEntries.find((x) => x.id === eid);
                        return e ? (
                          <button
                            key={eid}
                            className="ar-memo-chip"
                            onClick={() => onNavigate(eid)}
                          >
                            {e.question.slice(0, 25)}{e.question.length > 25 ? "…" : ""}
                          </button>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
