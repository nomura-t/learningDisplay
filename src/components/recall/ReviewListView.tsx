import type { QAEntry } from "../../types/qa";
import type { ActiveRecallMemo } from "../../utils/activeRecallStorage";
import { formatDateShort } from "../../utils/activeRecallStorage";
import "./MemoDetailView.css";

interface Props {
  memos: ActiveRecallMemo[];
  allEntries: QAEntry[];
  onViewDetail: (memoId: string) => void;
  onStartReview: (memoId: string) => void;
  onDelete: (memoId: string) => void;
}

export function ReviewListView({
  memos,
  allEntries,
  onViewDetail,
  onStartReview,
  onDelete,
}: Props) {
  const analyzed = memos.filter((m) => m.analyzed);
  const today = new Date().toISOString().split("T")[0];

  const dueMemos = analyzed
    .filter((m) => m.nextReviewDate <= today)
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));

  const upcomingMemos = analyzed
    .filter((m) => m.nextReviewDate > today)
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));

  return (
    <div className="rl-container">
      <h2 className="rl-title">復習リスト</h2>

      {dueMemos.length > 0 && (
        <div className="rl-section">
          <h3 className="rl-section-title rl-due">
            今日の復習
            <span className="rl-due-count">{dueMemos.length}</span>
          </h3>
          <div className="rl-list">
            {dueMemos.map((memo) => (
              <MemoCard
                key={memo.id}
                memo={memo}
                allEntries={allEntries}
                isDue
                onViewDetail={onViewDetail}
                onStartReview={onStartReview}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      )}

      {upcomingMemos.length > 0 && (
        <div className="rl-section">
          <h3 className="rl-section-title">今後の復習予定</h3>
          <div className="rl-list">
            {upcomingMemos.map((memo) => (
              <MemoCard
                key={memo.id}
                memo={memo}
                allEntries={allEntries}
                isDue={false}
                onViewDetail={onViewDetail}
                onStartReview={onStartReview}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      )}

      {analyzed.length === 0 && (
        <div className="rl-empty">
          <p>まだ復習メモがありません。</p>
          <p>下部の「能動想起メモ」から学んだことを書くと、復習リストに追加されます。</p>
        </div>
      )}
    </div>
  );
}

function MemoCard({
  memo,
  allEntries,
  isDue,
  onViewDetail,
  onStartReview,
  onDelete,
}: {
  memo: ActiveRecallMemo;
  allEntries: QAEntry[];
  isDue: boolean;
  onViewDetail: (id: string) => void;
  onStartReview: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const lastReview = memo.reviews[memo.reviews.length - 1];
  const relatedEntries = allEntries.filter((e) =>
    memo.relatedEntryIds.includes(e.id)
  );

  return (
    <div className={`rl-card ${isDue ? "rl-card-due" : ""}`}>
      <div className="rl-card-header">
        <span className="rl-card-date">
          作成: {formatDateShort(memo.createdAt)}
        </span>
        <span className="rl-card-schedule">
          復習日: {formatDateShort(memo.nextReviewDate)}
        </span>
        {lastReview && (
          <span className="rl-card-score">
            前回スコア: {lastReview.score}/5
          </span>
        )}
        <span className="rl-card-stats">
          復習{memo.reviews.length}回 / Q{memo.questions.length}問
        </span>
        <button
          className="bp-delete-btn"
          onClick={(e) => { e.stopPropagation(); onDelete(memo.id); }}
          title="削除"
        >
          ×
        </button>
      </div>

      <div className="rl-card-content" onClick={() => onViewDetail(memo.id)}>
        <p className="rl-card-text">{memo.content.slice(0, 150)}{memo.content.length > 150 ? "…" : ""}</p>
      </div>

      {relatedEntries.length > 0 && (
        <div className="rl-card-related">
          {relatedEntries.slice(0, 3).map((e) => (
            <span key={e.id} className="rl-card-chip">{e.question.slice(0, 20)}{e.question.length > 20 ? "…" : ""}</span>
          ))}
        </div>
      )}

      <div className="rl-card-footer">
        <button className="rl-card-detail-btn" onClick={() => onViewDetail(memo.id)}>
          詳細を見る
        </button>
        {isDue && (
          <button className="rl-card-review-btn" onClick={() => onStartReview(memo.id)}>
            復習テストを開始
          </button>
        )}
      </div>
    </div>
  );
}
