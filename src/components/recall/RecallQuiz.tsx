import { useState, useCallback } from "react";
import type { QAEntry } from "../../types/qa";
import type {
  ActiveRecallMemo,
  RecallReview,
} from "../../utils/activeRecallStorage";
import { formatDateShort } from "../../utils/activeRecallStorage";
import "./ActiveRecallMemo.css";

interface Props {
  memo: ActiveRecallMemo;
  allEntries: QAEntry[];
  onSubmitReview: (
    memoId: string,
    answers: { questionId: string; userAnswer: string }[],
    allEntries: QAEntry[]
  ) => Promise<RecallReview | null>;
  onNavigate: (id: string) => void;
  onClose: () => void;
}

export function RecallQuiz({
  memo,
  allEntries,
  onSubmitReview,
  onNavigate,
  onClose,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RecallReview | null>(null);

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    const answerList = memo.questions.map((q) => ({
      questionId: q.id,
      userAnswer: answers[q.id] ?? "",
    }));
    const review = await onSubmitReview(memo.id, answerList, allEntries);
    setResult(review);
    setSubmitting(false);
  }, [memo, answers, submitting, onSubmitReview, allEntries]);

  const relatedEntries = allEntries.filter((e) =>
    memo.relatedEntryIds.includes(e.id)
  );

  // 結果表示
  if (result) {
    return (
      <div className="rq-container">
        <div className="rq-header">
          <h2 className="rq-title">添削結果</h2>
          <button className="rq-close" onClick={onClose}>×</button>
        </div>

        <div className="rq-score">
          <span className="rq-score-label">理解度スコア</span>
          <span className="rq-score-value">{result.score}/5</span>
        </div>

        <div className="rq-feedback">
          <h3>全体フィードバック</h3>
          <p>{result.overallFeedback}</p>
        </div>

        <div className="rq-answers">
          {memo.questions.map((q, i) => {
            const ans = result.answers[i];
            return (
              <div
                key={q.id}
                className={`rq-answer-card ${ans?.correct ? "correct" : "incorrect"}`}
              >
                <div className="rq-answer-q">Q{i + 1}: {q.question}</div>
                <div className="rq-answer-user">
                  <span className="rq-answer-label">あなたの回答:</span>
                  {ans?.userAnswer || "(未回答)"}
                </div>
                <div className="rq-answer-eval">
                  <span className="rq-answer-label">添削:</span>
                  {ans?.evaluation}
                </div>
              </div>
            );
          })}
        </div>

        {relatedEntries.length > 0 && (
          <div className="rq-related">
            <h3>参照コンテンツ</h3>
            <div className="rq-related-list">
              {relatedEntries.map((e) => (
                <button
                  key={e.id}
                  className="rq-related-link"
                  onClick={() => onNavigate(e.id)}
                >
                  {e.question}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rq-footer">
          <span className="rq-next-date">
            次回復習: {formatDateShort(memo.nextReviewDate)}
          </span>
          <button className="rq-done-btn" onClick={onClose}>
            完了
          </button>
        </div>
      </div>
    );
  }

  // 質問フォーム
  return (
    <div className="rq-container">
      <div className="rq-header">
        <h2 className="rq-title">復習テスト</h2>
        <button className="rq-close" onClick={onClose}>×</button>
      </div>

      <div className="rq-memo-preview">
        <span className="rq-memo-label">元のメモ ({formatDateShort(memo.createdAt)})</span>
        <p>{memo.content.slice(0, 200)}{memo.content.length > 200 ? "…" : ""}</p>
      </div>

      {relatedEntries.length > 0 && (
        <div className="rq-related">
          <h3>関連コンテンツ（参考にしてください）</h3>
          <div className="rq-related-list">
            {relatedEntries.map((e) => (
              <button
                key={e.id}
                className="rq-related-link"
                onClick={() => onNavigate(e.id)}
              >
                {e.question}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rq-questions">
        {memo.questions.map((q, i) => (
          <div key={q.id} className="rq-question">
            <label className="rq-question-label">
              Q{i + 1}: {q.question}
            </label>
            {q.hint && (
              <span className="rq-question-hint">ヒント: {q.hint}</span>
            )}
            <textarea
              className="rq-question-input"
              value={answers[q.id] ?? ""}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
              }
              placeholder="自分の言葉で回答してください..."
              rows={3}
              disabled={submitting}
            />
          </div>
        ))}
      </div>

      {submitting && (
        <div className="ar-memo-status analyzing">
          <div className="ar-memo-spinner" />
          Claude Code が添削中...
        </div>
      )}

      <div className="rq-footer">
        <button className="rq-cancel-btn" onClick={onClose}>
          キャンセル
        </button>
        <button
          className="rq-submit-btn"
          onClick={handleSubmit}
          disabled={submitting || memo.questions.every((q) => !answers[q.id]?.trim())}
        >
          {submitting ? "添削中..." : "回答を送信して添削"}
        </button>
      </div>

      {memo.reviews.length > 0 && (
        <div className="rq-past-reviews">
          <h3>過去の復習履歴</h3>
          {memo.reviews.map((r) => (
            <div key={r.id} className="rq-past-review">
              <span className="rq-past-date">{formatDateShort(r.date)}</span>
              <span className="rq-past-score">スコア: {r.score}/5</span>
              <p className="rq-past-feedback">{r.overallFeedback}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
