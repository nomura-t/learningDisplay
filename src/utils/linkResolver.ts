import type { QAEntry } from "../types/qa";

export interface TermLink {
  term: string;
  targetId: string;
  targetQuestion: string;
}

export interface RelatedEntry {
  id: string;
  question: string;
  reason: string;
}

// リンクにすべきでない汎用ワード
const STOP_WORDS = new Set([
  "基礎", "基本", "基本概念", "入門", "概要", "応用", "実践",
  "中級", "上級", "初心者", "まとめ", "日記", "メモ",
  "型", "関数", "変数", "値", "データ", "コード", "例",
  "Rust", "TypeScript", "JavaScript", "Python", "Go",
  "セットアップ", "使い方", "運用", "出力",
  "禁煙", "習慣", "観察", "日記",
]);

const MIN_TERM_LENGTH = 3;

/**
 * エントリ内の本文から、他のエントリへのリンクになりうる用語を検出する（改善版）
 */
export function findTermLinks(
  entry: QAEntry,
  allEntries: QAEntry[]
): TermLink[] {
  const links: TermLink[] = [];
  const seen = new Set<string>();
  // コードブロックを除いた本文
  const textOnly = entry.answer.replace(/```[\s\S]*?```/g, "");

  for (const other of allEntries) {
    if (other.id === entry.id) continue;

    for (const keyword of other.tags) {
      if (!keyword || keyword.length < MIN_TERM_LENGTH) continue;
      if (seen.has(keyword)) continue;
      if (STOP_WORDS.has(keyword)) continue;
      if (entry.tags.includes(keyword)) continue;

      if (textOnly.includes(keyword) || entry.question.includes(keyword)) {
        seen.add(keyword);
        links.push({
          term: keyword,
          targetId: other.id,
          targetQuestion: other.question,
        });
      }
    }
  }

  return links;
}

/**
 * 関連エントリを検出する（タグの共通度、カテゴリの近さ）
 * ストップワードのタグは共通度計算から除外
 */
export function findRelatedEntries(
  entry: QAEntry,
  allEntries: QAEntry[]
): RelatedEntry[] {
  const scored: { entry: QAEntry; score: number; reason: string }[] = [];

  for (const other of allEntries) {
    if (other.id === entry.id) continue;

    let score = 0;
    const reasons: string[] = [];

    // タグの共通数（ストップワード除外）
    const commonTags = entry.tags.filter(
      (t) => other.tags.includes(t) && !STOP_WORDS.has(t)
    );
    if (commonTags.length > 0) {
      score += commonTags.length * 2;
      reasons.push(`共通タグ: ${commonTags.join(", ")}`);
    }

    // カテゴリパスの共通depth
    const commonDepth = commonPathDepth(
      entry.categoryPath,
      other.categoryPath
    );
    if (commonDepth > 0) {
      score += commonDepth * 3;
      if (commonDepth >= entry.categoryPath.length - 1) {
        reasons.push("同じカテゴリ内");
      } else {
        reasons.push(
          `上位カテゴリ共通: ${other.categoryPath.slice(0, commonDepth).join(" / ")}`
        );
      }
    }

    if (score > 0) {
      scored.push({
        entry: other,
        score,
        reason: reasons.join(" / "),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, 5).map((s) => ({
    id: s.entry.id,
    question: s.entry.question,
    reason: s.reason,
  }));
}

function commonPathDepth(a: string[], b: string[]): number {
  let depth = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] === b[i]) depth++;
    else break;
  }
  return depth;
}
