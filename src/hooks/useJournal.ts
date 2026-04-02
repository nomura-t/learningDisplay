import { useState, useEffect, useCallback, useRef } from "react";
import {
  loadJournal,
  saveJournal,
  type JournalData,
  type JournalEntry,
} from "../utils/journalStorage";
import type { QAEntry } from "../types/qa";
import { runClaude } from "../utils/claudeRunner";

export function useJournal(dataFilePath: string) {
  const [data, setData] = useState<JournalData>({ entries: [] });
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadJournal().then((d) => {
      setData(d);
      setLoaded(true);
    });
  }, []);

  const persist = useCallback((next: JournalData) => {
    setData(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveJournal(next), 300);
  }, []);

  const addEntry = useCallback(
    async (content: string, allEntries: QAEntry[]) => {
      const id = crypto.randomUUID();
      const entry: JournalEntry = {
        id,
        content,
        createdAt: new Date().toISOString(),
        summary: "",
        tags: [],
        relatedEntryIds: [],
        relatedJournalIds: [],
        suggestedContent: null,
        analyzed: false,
      };

      const next = { entries: [...data.entries, entry] };
      persist(next);

      // Claude に分析 + data.jsonへのコンテンツ追加を一括で依頼
      const entryList = allEntries
        .slice(-30)
        .map((e) => `- ID:${e.id} | ${e.question} | タグ:${e.tags.join(",")}`)
        .join("\n");

      const pastJournals = data.entries
        .slice(-10)
        .map((j) => `- ID:${j.id} | ${j.createdAt.split("T")[0]} | ${j.summary || j.content.slice(0, 50)}`)
        .join("\n");

      const prompt = `あなたには2つのタスクがあります。

## タスク1: ジャーナルの分析
以下のジャーナルを分析して、最後にJSON形式で結果を出力してください。

### ジャーナル本文
${content}

### 既存の学習コンテンツ
${entryList}

### 過去のジャーナル
${pastJournals || "(なし)"}

## タスク2: コンテンツとしてdata.jsonに追加
このジャーナルの内容を整形して、学習コンテンツとして ${dataFilePath} に追加してください。

記録日時: ${new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}

手順:
1. ${dataFilePath} を読み込む
2. ジャーナルの内容をきれいにMarkdown整形したエントリを作成
3. 内容から適切なquestion（タイトル）を付ける。日付も含める（例: 「3月27日：〇〇についての考察」）
4. answerの冒頭に記録日時のメタ情報を含める（例: "> 📅 2026年3月27日 14:30 に記録"）
5. 内容に応じた適切なcategoryPathを設定する（例: ["ジャーナル", "禁煙"], ["ジャーナル", "学習メモ"] など）
6. 要点まとめや構造化（見出し、リスト、表、Mermaid図）を追加して見やすくする
7. entries配列に追加し、lastUpdatedを更新してファイルを書き戻す

エントリ形式:
{
  "id": "${id}",
  "question": "日付入りのタイトル",
  "answer": "冒頭に記録日時 + Markdown整形された本文（要点まとめ + 構造化）",
  "tags": ["適切なタグ"],
  "categoryPath": ["ジャーナル", "適切なサブカテゴリ"],
  "timestamp": "${new Date().toISOString()}"
}

## 最後に以下のJSON形式で分析結果を出力してください

\`\`\`json
{
  "summary": "要点まとめ（2〜3文）",
  "tags": ["タグ1", "タグ2"],
  "relatedEntryIds": ["関連する学習コンテンツのID"],
  "relatedJournalIds": ["関連する過去ジャーナルのID"],
  "suggestedContent": "ジャーナルの内容から新しい洞察がある場合、追加コンテンツの提案。なければnull"
}
\`\`\``;

      const result = await runClaude(prompt);
      if (result.success) {
        try {
          const jsonMatch = result.output.match(/\{[\s\S]*\}(?=[^}]*$)/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            const updated = {
              entries: next.entries.map((e) =>
                e.id === id
                  ? {
                      ...e,
                      summary: parsed.summary || "",
                      tags: parsed.tags || [],
                      relatedEntryIds: parsed.relatedEntryIds || [],
                      relatedJournalIds: parsed.relatedJournalIds || [],
                      suggestedContent: parsed.suggestedContent || null,
                      analyzed: true,
                    }
                  : e
              ),
            };
            persist(updated);
            return { success: true, entryId: id, suggestion: parsed.suggestedContent };
          }
        } catch { /* ignore */ }
      }

      persist({
        entries: next.entries.map((e) =>
          e.id === id ? { ...e, analyzed: true } : e
        ),
      });
      return { success: false, entryId: id, suggestion: null };
    },
    [data, persist, dataFilePath]
  );

  const acceptSuggestion = useCallback(
    async (journalId: string, _allEntries: QAEntry[]) => {
      const entry = data.entries.find((e) => e.id === journalId);
      if (!entry?.suggestedContent) return;

      const prompt = `以下の提案に基づいて新しい学習コンテンツを作成し、データファイルに追加してください。

提案内容: ${entry.suggestedContent}
元のジャーナル: ${entry.content.slice(0, 500)}
データファイル: ${dataFilePath}

手順:
1. ${dataFilePath} を読み込む
2. 提案に基づいた新しいエントリを追加（Mermaid図含むMarkdown）
3. 適切なcategoryPath, tagsを設定
4. lastUpdatedを更新してファイルを書き戻す`;

      await runClaude(prompt);

      persist({
        entries: data.entries.map((e) =>
          e.id === journalId ? { ...e, suggestedContent: null } : e
        ),
      });
    },
    [data, persist, dataFilePath]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      persist({ entries: data.entries.filter((e) => e.id !== id) });
    },
    [data, persist]
  );

  return {
    entries: data.entries,
    addEntry,
    acceptSuggestion,
    deleteEntry,
    loaded,
  };
}
