import type { QAEntry } from "../../types/qa";
import type { DueEntry } from "../../hooks/useRecall";
import {
  formatRelativeDateJa,
  REVIEW_INTERVALS,
} from "../../utils/recallStorage";
import "./ReviewDashboard.css";

interface ReviewDashboardProps {
  dueEntries: DueEntry[];
  allEntries: QAEntry[];
  onNavigate: (id: string) => void;
}

export function ReviewDashboard({
  dueEntries,
  onNavigate,
}: ReviewDashboardProps) {
  if (dueEntries.length === 0) {
    return (
      <div className="review-dashboard">
        <div className="review-empty">
          <div className="review-empty-icon">&#x2705;</div>
          <h3>復習するエントリはありません</h3>
          <p>
            コンテンツを閲覧し、能動想起パネルで学んだことを記録すると、
            スペースドリピティション（間隔反復）に基づいて復習スケジュールが設定されます。
          </p>
        </div>
      </div>
    );
  }

  // Group by timing: overdue, today, tomorrow, this week
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfterTomorrow = new Date(today);
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

  const overdue: DueEntry[] = [];
  const todayEntries: DueEntry[] = [];
  const tomorrowEntries: DueEntry[] = [];

  for (const due of dueEntries) {
    const reviewDate = new Date(due.recall.nextReviewDate);
    const reviewDay = new Date(
      reviewDate.getFullYear(),
      reviewDate.getMonth(),
      reviewDate.getDate()
    );

    if (reviewDay < today) {
      overdue.push(due);
    } else if (reviewDay.getTime() === today.getTime()) {
      todayEntries.push(due);
    } else {
      tomorrowEntries.push(due);
    }
  }

  const sections = [
    { label: "期限超過", entries: overdue, urgent: true },
    { label: "今日", entries: todayEntries, urgent: false },
    { label: "明日以降", entries: tomorrowEntries, urgent: false },
  ].filter((s) => s.entries.length > 0);

  return (
    <div className="review-dashboard">
      <div className="review-dashboard-inner">
        <div className="review-header">
          <h2 className="review-title">復習ダッシュボード</h2>
          <span className="review-count">
            {dueEntries.length}件のエントリが復習待ちです
          </span>
        </div>

        <div className="review-intervals-info">
          <span className="review-intervals-label">復習間隔:</span>
          {REVIEW_INTERVALS.map((days, i) => (
            <span key={i} className="review-interval-badge">
              {days}日
            </span>
          ))}
        </div>

        {sections.map((section) => (
          <div key={section.label} className="review-section">
            <div
              className={`review-section-title ${section.urgent ? "review-section-urgent" : ""}`}
            >
              {section.label}
              <span className="review-section-count">
                {section.entries.length}件
              </span>
            </div>
            <div className="review-cards">
              {section.entries.map((due) => {
                const lastOutput =
                  due.recall.outputs[due.recall.outputs.length - 1];
                const daysSinceReview = Math.floor(
                  (now.getTime() -
                    new Date(due.recall.lastReviewedAt).getTime()) /
                    (1000 * 60 * 60 * 24)
                );

                return (
                  <div key={due.entryId} className="review-card">
                    <div className="review-card-header">
                      <h4 className="review-card-question">
                        {due.entry.question}
                      </h4>
                      <div className="review-card-meta">
                        <span className="review-card-category">
                          {due.entry.categoryPath.join(" / ")}
                        </span>
                      </div>
                    </div>
                    <div className="review-card-body">
                      <div className="review-card-stats">
                        <span className="review-card-stat">
                          最終復習: {daysSinceReview}日前
                        </span>
                        <span className="review-card-stat">
                          想起記録: {due.recall.outputs.length}回
                        </span>
                        <span className="review-card-stat">
                          予定日: {formatRelativeDateJa(due.recall.nextReviewDate)}
                        </span>
                      </div>
                      {lastOutput && (
                        <div className="review-card-preview">
                          <div className="review-card-preview-label">
                            前回の想起:
                          </div>
                          <div className="review-card-preview-text">
                            {lastOutput.content.length > 120
                              ? lastOutput.content.slice(0, 120) + "..."
                              : lastOutput.content}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="review-card-footer">
                      <button
                        className="review-card-btn"
                        onClick={() => onNavigate(due.entryId)}
                      >
                        復習する
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
