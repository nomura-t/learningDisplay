import type { QAEntry } from "../../types/qa";
import type { ActiveRecallMemo } from "../../utils/activeRecallStorage";
import { formatDateShort } from "../../utils/activeRecallStorage";
import "./MemoDetailView.css";

interface Props {
  memo: ActiveRecallMemo;
  allEntries: QAEntry[];
  onNavigate: (id: string) => void;
  onStartReview: () => void;
  onClose: () => void;
}

export function MemoDetailView({
  memo,
  allEntries,
  onNavigate,
  onStartReview,
  onClose,
}: Props) {
  const relatedEntries = allEntries.filter((e) =>
    memo.relatedEntryIds.includes(e.id)
  );
  const isDue = new Date(memo.nextReviewDate) <= new Date();

  return (
    <div className="md-container">
      <div className="md-header">
        <h2 className="md-title">能動想起メモ詳細</h2>
        <button className="md-close" onClick={onClose}>×</button>
      </div>

      {/* メモ本文 */}
      <div className="md-section">
        <div className="md-section-header">
          <span className="md-section-label">メモ内容</span>
          <span className="md-date">{formatDateShort(memo.createdAt)}</span>
        </div>
        <div className="md-memo-body">
          {memo.content.split("\n").map((line, i) => (
            <p key={i}>{line || "\u00A0"}</p>
          ))}
        </div>
      </div>

      {/* 関連コンテンツ */}
      {relatedEntries.length > 0 && (
        <div className="md-section">
          <span className="md-section-label">関連コンテンツ</span>
          <div className="md-related-list">
            {relatedEntries.map((e) => (
              <button
                key={e.id}
                className="md-related-link"
                onClick={() => onNavigate(e.id)}
              >
                <span className="md-related-q">{e.question}</span>
                <span className="md-related-cat">{e.categoryPath.join(" / ")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 質問一覧 */}
      {memo.questions.length > 0 && (
        <div className="md-section">
          <span className="md-section-label">生成された質問</span>
          <div className="md-questions">
            {memo.questions.map((q, i) => (
              <div key={q.id} className="md-question-item">
                <span className="md-question-num">Q{i + 1}</span>
                <span className="md-question-text">{q.question}</span>
                {q.hint && <span className="md-question-hint">ヒント: {q.hint}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 復習スケジュール */}
      <div className="md-section">
        <div className="md-schedule">
          <span className="md-schedule-label">
            次回復習: {formatDateShort(memo.nextReviewDate)}
            {isDue && <span className="md-due-badge">復習期限</span>}
          </span>
          {isDue && (
            <button className="md-start-review" onClick={onStartReview}>
              復習テストを開始
            </button>
          )}
        </div>
      </div>

      {/* 復習履歴 */}
      {memo.reviews.length > 0 && (
        <div className="md-section">
          <span className="md-section-label">復習履歴 ({memo.reviews.length}回)</span>
          <div className="md-reviews">
            {[...memo.reviews].reverse().map((review) => {
              const date = new Date(review.date).toLocaleDateString("ja-JP", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
              return (
                <div key={review.id} className="md-review-card">
                  <div className="md-review-header">
                    <span className="md-review-date">{date}</span>
                    <span className="md-review-score">スコア: {review.score}/5</span>
                    <div className="md-review-score-bar">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span
                          key={n}
                          className={`md-score-dot ${n <= review.score ? "filled" : ""}`}
                        />
                      ))}
                    </div>
                  </div>

                  {review.overallFeedback && (
                    <div className="md-review-feedback">
                      {review.overallFeedback}
                    </div>
                  )}

                  <div className="md-review-answers">
                    {review.answers.map((ans, i) => {
                      const q = memo.questions.find((qq) => qq.id === ans.questionId);
                      return (
                        <div key={i} className={`md-answer ${ans.correct ? "correct" : "incorrect"}`}>
                          <div className="md-answer-q">
                            Q{i + 1}: {q?.question ?? "?"}
                          </div>
                          <div className="md-answer-row">
                            <span className="md-answer-label">回答:</span>
                            <span>{ans.userAnswer || "(未回答)"}</span>
                          </div>
                          <div className="md-answer-row eval">
                            <span className="md-answer-label">添削:</span>
                            <span>{ans.evaluation}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
