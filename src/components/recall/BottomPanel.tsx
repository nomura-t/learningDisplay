import { useState, useCallback } from "react";
import type { QAEntry } from "../../types/qa";
import type { ActiveRecallMemo } from "../../utils/activeRecallStorage";
import type { JournalEntry } from "../../utils/journalStorage";
import { formatDateShort } from "../../utils/activeRecallStorage";
import { formatDateFull } from "../../utils/journalStorage";
import type { PanelPosition } from "../../hooks/useSettings";
import { runClaude } from "../../utils/claudeRunner";
import "./BottomPanel.css";

type Mode = "recall" | "journal" | "content";

interface Props {
  allEntries: QAEntry[];
  dataFilePath: string;
  panelPosition: PanelPosition;
  onTogglePosition: () => void;
  // Active Recall
  memos: ActiveRecallMemo[];
  onSubmitMemo: (content: string, allEntries: QAEntry[]) => Promise<{ success: boolean; memoId: string }>;
  onDeleteMemo: (id: string) => void;
  onStartReview: (memoId: string) => void;
  // Journal
  journalEntries: JournalEntry[];
  onSubmitJournal: (content: string, allEntries: QAEntry[]) => Promise<{ success: boolean; entryId: string; suggestion: string | null }>;
  onAcceptSuggestion: (journalId: string, allEntries: QAEntry[]) => void;
  onDeleteJournal: (id: string) => void;
  // Navigation
  onNavigate: (id: string) => void;
  onViewMemoDetail: (memoId: string) => void;
}

export function BottomPanel({
  allEntries,
  dataFilePath,
  panelPosition,
  onTogglePosition,
  memos,
  onSubmitMemo,
  onDeleteMemo,
  onStartReview,
  journalEntries,
  onSubmitJournal,
  onAcceptSuggestion,
  onDeleteJournal,
  onNavigate,
  onViewMemoDetail,
}: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const [mode, setMode] = useState<Mode>("recall");
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastJournalResult, setLastJournalResult] = useState<JournalEntry | null>(null);
  const [contentResult, setContentResult] = useState<{ output: string; success: boolean } | null>(null);

  const handleSubmit = useCallback(async () => {
    if (!draft.trim() || submitting) return;
    setSubmitting(true);
    setContentResult(null);

    if (mode === "recall") {
      await onSubmitMemo(draft.trim(), allEntries);
    } else if (mode === "journal") {
      const result = await onSubmitJournal(draft.trim(), allEntries);
      setTimeout(() => {
        const entry = journalEntries.find((e) => e.id === result.entryId);
        if (entry) setLastJournalResult(entry);
        onNavigate(result.entryId);
      }, 3000);
    } else if (mode === "content") {
      // コンテンツ追加: Claude にフレームワーク適用 + 前提知識・深掘り生成も依頼
      const existingTopics = allEntries
        .slice(-30)
        .map((e) => `${e.id.slice(0,8)}|${e.question.slice(0,40)}|${e.tags.join(",")}`)
        .join("\n");

      const prompt = `以下のユーザー入力を学習コンテンツとして ${dataFilePath} に追加してください。

## ユーザー入力
${draft.trim()}

## 既存コンテンツ（重複を避けるため確認）
${existingTopics}

## 指示
1. ${dataFilePath} を読み込む
2. ユーザー入力を分析し、認知科学11ステップフレームワークで構造化したエントリを作成:
   - 前提知識（アナロジー共通点+相違点）
   - なぜ重要か（フック）
   - 一文まとめ（What+Why）
   - まず考えてみよう🤔
   - 段階的説明（Mermaid図+思考コメント付きコード）
   - よくある間違い2パターン
   - 変化で理解する
   - 位置づけ図
   - 確認してみよう（再生/弁別/転移/生成）
   - 振り返り
3. 前提知識が既存コンテンツに無い場合、前提知識エントリも新規作成する（sourceId設定、relationType="prerequisite"）
4. 内容を深掘りすべき箇所があれば、深掘りエントリも作成する（sourceId設定、relationType="split"）
5. 適切なcategoryPath, tagsを設定
6. タグ禁止: 基礎,基本,入門,型,Rust,TypeScript等の汎用語。3文字以上5個以下
7. entries配列に追加してlastUpdatedを更新、書き戻す
8. 追加したエントリのquestionをリストで報告する`;

      const result = await runClaude(prompt);
      setContentResult(result);
    }

    setSubmitting(false);
    setDraft("");
  }, [draft, submitting, mode, onSubmitMemo, onSubmitJournal, allEntries, journalEntries, dataFilePath, onNavigate]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  const recentMemos = [...memos]
    .filter((m) => m.analyzed)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const recentJournals = [...journalEntries]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const placeholders: Record<Mode, string> = {
    recall: "学んだことを自分の言葉で書く → 分析・質問生成・復習登録",
    journal: "自由にジャーナルを書く → 分析・タグ付け・関連記事の発見",
    content: "学びたいトピックや知識を入力 → フレームワークで構造化・前提知識も自動生成",
  };

  const submitLabels: Record<Mode, string> = {
    recall: "送信して分析",
    journal: "ジャーナル追加",
    content: "コンテンツ追加",
  };

  return (
    <div className={`bp-panel bp-panel-${panelPosition}`}>
      <div className="bp-header">
        <button
          className="bp-position-toggle"
          onClick={onTogglePosition}
          title={panelPosition === "bottom" ? "右に移動" : "下に移動"}
          aria-label={panelPosition === "bottom" ? "パネルを右に" : "パネルを下に"}
        >
          {panelPosition === "bottom" ? "⇥" : "⇩"}
        </button>
        <div className="bp-mode-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={mode === "recall"}
            className={`bp-mode-tab ${mode === "recall" ? "active" : ""}`}
            onClick={() => { setMode("recall"); setIsOpen(true); }}
          >
            能動想起
          </button>
          <button
            role="tab"
            aria-selected={mode === "journal"}
            className={`bp-mode-tab ${mode === "journal" ? "active" : ""}`}
            onClick={() => { setMode("journal"); setIsOpen(true); }}
          >
            ジャーナル
          </button>
          <button
            role="tab"
            aria-selected={mode === "content"}
            className={`bp-mode-tab ${mode === "content" ? "active" : ""}`}
            onClick={() => { setMode("content"); setIsOpen(true); }}
          >
            コンテンツ追加
          </button>
        </div>
        <button
          className="bp-toggle"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-label={isOpen ? "パネルを閉じる" : "パネルを開く"}
        >
          <span className={`bp-arrow ${isOpen ? "open" : ""}`}>▶</span>
        </button>
      </div>

      {isOpen && (
        <div className="bp-body">
          <div className="bp-input-area">
            <textarea
              className="bp-textarea"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholders[mode]}
              rows={4}
              disabled={submitting}
            />
            <div className="bp-input-footer">
              <span className="bp-hint">⌘+Enter で送信</span>
              <button
                className="bp-submit"
                onClick={handleSubmit}
                disabled={submitting || !draft.trim()}
              >
                {submitting ? "処理中..." : submitLabels[mode]}
              </button>
            </div>
          </div>

          {submitting && (
            <div className="bp-status">
              <div className="bp-spinner" />
              {mode === "content"
                ? "Claude Code がコンテンツを構造化・前提知識を分析中..."
                : `Claude Code が${mode === "recall" ? "メモを分析" : "ジャーナルを分析"}中...`}
            </div>
          )}

          {/* コンテンツ追加結果 */}
          {mode === "content" && contentResult && (
            <div className={`bp-content-result ${contentResult.success ? "success" : "error"}`}>
              <div className="bp-result-header">
                {contentResult.success ? "コンテンツ追加完了" : "エラー"}
              </div>
              <pre className="bp-result-output">
                {contentResult.output.slice(0, 500)}
              </pre>
            </div>
          )}

          {/* ジャーナル分析結果 */}
          {mode === "journal" && lastJournalResult && lastJournalResult.analyzed && (
            <div className="bp-journal-result">
              <div className="bp-result-header">分析完了</div>
              {lastJournalResult.summary && (
                <p className="bp-result-summary">{lastJournalResult.summary}</p>
              )}
              {lastJournalResult.tags.length > 0 && (
                <div className="bp-result-tags">
                  {lastJournalResult.tags.map((t) => (
                    <span key={t} className="bp-tag">{t}</span>
                  ))}
                </div>
              )}
              {lastJournalResult.suggestedContent && (
                <div className="bp-suggestion">
                  <p className="bp-suggestion-text">
                    新しい洞察があります: {lastJournalResult.suggestedContent}
                  </p>
                  <button
                    className="bp-suggestion-accept"
                    onClick={() => onAcceptSuggestion(lastJournalResult.id, allEntries)}
                  >
                    コンテンツを作成する
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 履歴表示 */}
          {mode === "recall" ? (
            recentMemos.length > 0 && (
              <div className="bp-history">
                <h4 className="bp-history-title">能動想起メモ履歴</h4>
                {recentMemos.map((memo) => (
                  <div key={memo.id} className="bp-history-item">
                    <div className="bp-history-header">
                      <span className="bp-history-date">{formatDateShort(memo.createdAt)}</span>
                      <span className="bp-history-stats">Q{memo.questions.length} / 復習{memo.reviews.length}回</span>
                      {memo.reviews.length > 0 && (
                        <span className="bp-score-badge">
                          {memo.reviews[memo.reviews.length - 1].score}/5
                        </span>
                      )}
                      <button className="bp-detail-btn" onClick={() => onViewMemoDetail(memo.id)}>
                        詳細
                      </button>
                      {new Date(memo.nextReviewDate) <= new Date() && (
                        <button className="bp-review-btn" onClick={() => onStartReview(memo.id)}>
                          復習する
                        </button>
                      )}
                      <button className="bp-delete-btn" onClick={() => onDeleteMemo(memo.id)} title="削除">
                        ×
                      </button>
                    </div>
                    <p className="bp-history-content">
                      {memo.content.slice(0, 80)}{memo.content.length > 80 ? "…" : ""}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : mode === "journal" ? (
            recentJournals.length > 0 && (
              <div className="bp-history">
                <h4 className="bp-history-title">ジャーナル履歴</h4>
                {recentJournals.map((j) => (
                  <div key={j.id} className="bp-history-item">
                    <div className="bp-history-header">
                      <span className="bp-history-date">{formatDateFull(j.createdAt)}</span>
                      {j.tags.length > 0 && (
                        <div className="bp-history-tags">
                          {j.tags.slice(0, 3).map((t) => (
                            <span key={t} className="bp-tag-sm">{t}</span>
                          ))}
                        </div>
                      )}
                      <button className="bp-delete-btn" onClick={() => onDeleteJournal(j.id)} title="削除">
                        ×
                      </button>
                    </div>
                    {j.summary && <p className="bp-history-summary">{j.summary}</p>}
                    <p className="bp-history-content">
                      {j.content.slice(0, 100)}{j.content.length > 100 ? "…" : ""}
                    </p>
                    {j.relatedEntryIds.length > 0 && (
                      <div className="bp-history-links">
                        {j.relatedEntryIds.map((eid) => {
                          const e = allEntries.find((x) => x.id === eid);
                          return e ? (
                            <button key={eid} className="bp-link-chip" onClick={() => onNavigate(eid)}>
                              {e.question.slice(0, 20)}…
                            </button>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="bp-content-guide">
              <p>トピック名、概念、質問など自由に入力してください。</p>
              <p>Claude Code が認知科学フレームワークで構造化し、前提知識や深掘りコンテンツも自動生成します。</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
