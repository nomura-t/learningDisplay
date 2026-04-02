import { useState, useEffect, useCallback, useRef } from "react";
import {
  loadActiveRecalls,
  saveActiveRecalls,
  getNextReviewDate,
  getDueMemos,
  type ActiveRecallData,
  type ActiveRecallMemo,
  type RecallReview,
} from "../utils/activeRecallStorage";
import type { QAEntry } from "../types/qa";
import { runClaude } from "../utils/claudeRunner";

export function useActiveRecall(_dataFilePath: string) {
  const [data, setData] = useState<ActiveRecallData>({ memos: [] });
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadActiveRecalls().then((d) => {
      setData(d);
      setLoaded(true);
    });
  }, []);

  const persist = useCallback((next: ActiveRecallData) => {
    setData(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveActiveRecalls(next), 300);
  }, []);

  // 能動想起メモを追加してClaude分析を実行
  const addMemo = useCallback(
    async (content: string, allEntries: QAEntry[]) => {
      const id = crypto.randomUUID();
      const memo: ActiveRecallMemo = {
        id,
        content,
        createdAt: new Date().toISOString(),
        relatedEntryIds: [],
        questions: [],
        reviews: [],
        nextReviewDate: getNextReviewDate(0),
        intervalIndex: 0,
        analyzed: false,
      };

      // まず保存
      const next = { memos: [...data.memos, memo] };
      persist(next);

      // Claude分析を実行
      const entryList = allEntries
        .map((e) => `- ID: ${e.id} | ${e.question} | タグ: ${e.tags.join(", ")}`)
        .join("\n");

      const prompt = `以下の「能動想起メモ」を分析して、JSON形式で結果を返してください。

## 能動想起メモ
${content}

## 利用可能なエントリ一覧
${entryList}

## 指示
1. このメモと関連するエントリのIDを特定してください
2. このメモの内容の理解度を確認する質問を2〜3問作成してください
3. 以下のJSON形式で出力してください（JSONのみ、他のテキストは不要）

\`\`\`json
{
  "relatedEntryIds": ["id1", "id2"],
  "questions": [
    {
      "id": "q1",
      "question": "質問文",
      "hint": "ヒント（関連するキーワードや概念）",
      "relatedEntryIds": ["関連エントリID"]
    }
  ]
}
\`\`\`

重要: 純粋なJSONのみ返してください。マークダウンのコードブロックで囲んでも構いません。`;

      const result = await runClaude(prompt);
      if (result.success) {
        try {
          // JSONを抽出
          const jsonMatch = result.output.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            const updated = {
              memos: next.memos.map((m) =>
                m.id === id
                  ? {
                      ...m,
                      relatedEntryIds: parsed.relatedEntryIds || [],
                      questions: parsed.questions || [],
                      analyzed: true,
                    }
                  : m
              ),
            };
            persist(updated);
            return { success: true, memoId: id };
          }
        } catch {
          // JSON解析失敗でもメモ自体は保存済み
        }
      }

      // 分析失敗でもメモは保存、analyzed=trueにして復習リストには入れる
      const fallback = {
        memos: next.memos.map((m) =>
          m.id === id ? { ...m, analyzed: true } : m
        ),
      };
      persist(fallback);
      return { success: false, memoId: id };
    },
    [data, persist]
  );

  // 復習の回答を送ってClaude添削
  const submitReview = useCallback(
    async (
      memoId: string,
      answers: { questionId: string; userAnswer: string }[],
      allEntries: QAEntry[]
    ) => {
      const memo = data.memos.find((m) => m.id === memoId);
      if (!memo) return null;

      const questionsText = memo.questions
        .map((q, i) => {
          const ans = answers.find((a) => a.questionId === q.id);
          return `Q${i + 1}: ${q.question}\nユーザーの回答: ${ans?.userAnswer ?? "(未回答)"}`;
        })
        .join("\n\n");

      const relatedContent = allEntries
        .filter((e) => memo.relatedEntryIds.includes(e.id))
        .map((e) => `## ${e.question}\n${e.answer.slice(0, 500)}`)
        .join("\n\n---\n\n");

      const prompt = `以下の能動想起テストの回答を添削してください。

## 元のメモ
${memo.content}

## 関連する学習コンテンツ
${relatedContent}

## 質問と回答
${questionsText}

## 指示
各回答を添削し、以下のJSON形式で返してください。
- 正しい部分を認め、誤りや不足があれば具体的に指摘してください
- 関連するコンテンツを参照して正確な情報を提供してください
- 全体的なフィードバックも書いてください

\`\`\`json
{
  "answers": [
    {
      "questionId": "q1",
      "evaluation": "添削コメント",
      "correct": true
    }
  ],
  "overallFeedback": "全体的なフィードバック",
  "score": 4
}
\`\`\`

重要: 純粋なJSONのみ返してください。`;

      const result = await runClaude(prompt);
      let review: RecallReview | null = null;

      if (result.success) {
        try {
          const jsonMatch = result.output.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            review = {
              id: crypto.randomUUID(),
              date: new Date().toISOString(),
              answers: (parsed.answers || []).map(
                (a: { questionId: string; evaluation: string; correct: boolean }, i: number) => ({
                  questionId: a.questionId || answers[i]?.questionId,
                  userAnswer: answers[i]?.userAnswer ?? "",
                  evaluation: a.evaluation,
                  correct: a.correct,
                })
              ),
              overallFeedback: parsed.overallFeedback || "",
              score: parsed.score || 3,
            };
          }
        } catch {
          // fallback
        }
      }

      if (!review) {
        review = {
          id: crypto.randomUUID(),
          date: new Date().toISOString(),
          answers: answers.map((a) => ({
            ...a,
            evaluation: "分析できませんでした",
            correct: true,
          })),
          overallFeedback: "添削を実行できませんでした。",
          score: 3,
        };
      }

      // インターバルを進めて保存
      const updated = {
        memos: data.memos.map((m) =>
          m.id === memoId
            ? {
                ...m,
                reviews: [...m.reviews, review!],
                intervalIndex: m.intervalIndex + 1,
                nextReviewDate: getNextReviewDate(m.intervalIndex + 1),
              }
            : m
        ),
      };
      persist(updated);
      return review;
    },
    [data, persist]
  );

  const dueMemos = getDueMemos(data.memos);

  const getMemo = useCallback(
    (id: string) => data.memos.find((m) => m.id === id) ?? null,
    [data]
  );

  const deleteMemo = useCallback(
    (id: string) => {
      persist({ memos: data.memos.filter((m) => m.id !== id) });
    },
    [data, persist]
  );

  return {
    memos: data.memos,
    dueMemos,
    dueCount: dueMemos.length,
    addMemo,
    submitReview,
    deleteMemo,
    getMemo,
    loaded,
  };
}
