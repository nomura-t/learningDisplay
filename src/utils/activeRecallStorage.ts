/**
 * 能動想起メモのデータ管理
 * ~/.learning-display/active-recall.json に保存
 */

export interface ActiveRecallMemo {
  id: string;
  content: string;
  createdAt: string;
  relatedEntryIds: string[];
  questions: RecallQuestion[];
  reviews: RecallReview[];
  nextReviewDate: string;
  intervalIndex: number; // 0=1d, 1=3d, 2=7d, 3=14d, 4=30d
  analyzed: boolean;
}

export interface RecallQuestion {
  id: string;
  question: string;
  hint: string;
  relatedEntryIds: string[];
}

export interface RecallReview {
  id: string;
  date: string;
  answers: ReviewAnswer[];
  overallFeedback: string;
  score: number; // 1-5
}

export interface ReviewAnswer {
  questionId: string;
  userAnswer: string;
  evaluation: string;
  correct: boolean;
}

export interface ActiveRecallData {
  memos: ActiveRecallMemo[];
}

const FILE_PATH = ".learning-display/active-recall.json";
const INTERVALS = [1, 3, 7, 14, 30];

export function getNextReviewDate(intervalIndex: number): string {
  const days = INTERVALS[Math.min(intervalIndex, INTERVALS.length - 1)];
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

export async function loadActiveRecalls(): Promise<ActiveRecallData> {
  try {
    const { readTextFile, BaseDirectory } = await import("@tauri-apps/plugin-fs");
    const content = await readTextFile(FILE_PATH, { baseDir: BaseDirectory.Home });
    return JSON.parse(content) as ActiveRecallData;
  } catch {
    return { memos: [] };
  }
}

export async function saveActiveRecalls(data: ActiveRecallData): Promise<void> {
  try {
    const { writeTextFile, mkdir, BaseDirectory } = await import("@tauri-apps/plugin-fs");
    await mkdir(".learning-display", { baseDir: BaseDirectory.Home, recursive: true }).catch(() => {});
    await writeTextFile(FILE_PATH, JSON.stringify(data, null, 2), { baseDir: BaseDirectory.Home });
  } catch (err) {
    console.error("Failed to save active recalls:", err);
  }
}

export function getDueMemos(memos: ActiveRecallMemo[]): ActiveRecallMemo[] {
  const today = new Date().toISOString().split("T")[0];
  return memos
    .filter((m) => m.analyzed && m.nextReviewDate <= today)
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("ja-JP", { month: "short", day: "numeric" });
}
