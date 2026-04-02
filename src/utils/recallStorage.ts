/**
 * リコール（能動想起）データの管理
 * ~/.learning-display/recall.json に保存
 */

export interface RecallOutput {
  id: string;
  content: string;
  createdAt: string;
  referencedEntryIds: string[];
}

export interface RecallEntry {
  outputs: RecallOutput[];
  nextReviewDate: string;
  intervalIndex: number;
  lastReviewedAt: string;
}

export interface RecallData {
  [entryId: string]: RecallEntry;
}

const RECALL_PATH = ".learning-display/recall.json";

export async function loadRecallData(): Promise<RecallData> {
  try {
    const { readTextFile, BaseDirectory } = await import(
      "@tauri-apps/plugin-fs"
    );
    const content = await readTextFile(RECALL_PATH, {
      baseDir: BaseDirectory.Home,
    });
    return JSON.parse(content) as RecallData;
  } catch {
    return {};
  }
}

export async function saveRecallData(data: RecallData): Promise<void> {
  try {
    const { writeTextFile, mkdir, BaseDirectory } = await import(
      "@tauri-apps/plugin-fs"
    );
    await mkdir(".learning-display", {
      baseDir: BaseDirectory.Home,
      recursive: true,
    }).catch(() => {});
    await writeTextFile(RECALL_PATH, JSON.stringify(data, null, 2), {
      baseDir: BaseDirectory.Home,
    });
  } catch (err) {
    console.error("Failed to save recall data:", err);
  }
}

/** スペースドリピティションの間隔（日数） */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30];

/**
 * 次のレビュー日を計算
 */
export function calculateNextReviewDate(intervalIndex: number): string {
  const days = REVIEW_INTERVALS[Math.min(intervalIndex, REVIEW_INTERVALS.length - 1)];
  const next = new Date();
  next.setDate(next.getDate() + days);
  next.setHours(0, 0, 0, 0);
  return next.toISOString();
}

/**
 * 日付を日本語ロケールでフォーマット
 */
export function formatDateJa(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * 相対的な日付表示（日本語）
 */
export function formatRelativeDateJa(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "今日";
  if (diffDays === 1) return "明日";
  if (diffDays === -1) return "昨日";
  if (diffDays > 0) return `${diffDays}日後`;
  return `${Math.abs(diffDays)}日前`;
}

/**
 * エントリがレビュー期限内かチェック
 */
export function isDueForReview(entry: RecallEntry): boolean {
  if (!entry.nextReviewDate) return false;
  const now = new Date();
  const reviewDate = new Date(entry.nextReviewDate);
  return reviewDate <= now;
}

/**
 * エントリが今週中にレビュー期限かチェック
 */
export function isDueThisWeek(entry: RecallEntry): boolean {
  if (!entry.nextReviewDate) return false;
  const now = new Date();
  const endOfWeek = new Date(now);
  endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()));
  endOfWeek.setHours(23, 59, 59, 999);
  const reviewDate = new Date(entry.nextReviewDate);
  return reviewDate <= endOfWeek;
}
