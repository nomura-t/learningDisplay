import { useMemo, useState } from "react";
import type { QAEntry, RelationType } from "../../types/qa";
import { MarkdownRenderer, type TermMapping } from "./MarkdownRenderer";
import { NoteEditor } from "./NoteEditor";
import {
  findRelatedEntries,
  findTermLinks,
} from "../../utils/linkResolver";
import "../../styles/markdown.css";

interface Props {
  entry: QAEntry;
  allEntries: QAEntry[];
  theme: "light" | "dark";
  onNavigate: (id: string) => void;
  noteContent: string;
  noteUpdatedAt: string | null;
  onNoteChange: (entryId: string, content: string) => void;
}

const RELATION_LABELS: Record<RelationType, { title: string; icon: string }> = {
  prerequisite: { title: "前提知識", icon: "📚" },
  split: { title: "詳細解説", icon: "🔍" },
  exercise: { title: "練習問題", icon: "✏️" },
};

export function QADisplay({
  entry,
  allEntries,
  theme,
  onNavigate,
  noteContent,
  noteUpdatedAt,
  onNoteChange,
}: Props) {
  const date = new Date(entry.timestamp);
  const formattedDate = date.toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const relatedEntries = useMemo(
    () => findRelatedEntries(entry, allEntries),
    [entry, allEntries]
  );

  const termLinks = useMemo(
    () => findTermLinks(entry, allEntries),
    [entry, allEntries]
  );

  // このエントリから生成された子エントリ（分割/前提知識/練習問題）
  const childEntries = useMemo(() => {
    const children: Record<RelationType, QAEntry[]> = {
      prerequisite: [],
      split: [],
      exercise: [],
    };
    for (const e of allEntries) {
      if (e.sourceId === entry.id && e.relationType) {
        children[e.relationType].push(e);
      }
    }
    return children;
  }, [entry.id, allEntries]);

  const hasChildren = Object.values(childEntries).some((a) => a.length > 0);

  // 本文中の用語リンク用マッピング（改善版）
  const termMappings = useMemo<TermMapping[]>(() => {
    // リンクにすべきでない汎用的すぎるワード
    const STOP_WORDS = new Set([
      "基礎", "基本", "基本概念", "入門", "概要", "応用", "実践",
      "中級", "上級", "初心者", "まとめ", "日記", "メモ",
      "型", "関数", "変数", "値", "データ", "コード", "例",
      "Rust", "TypeScript", "JavaScript", "Python", "Go",
      "セットアップ", "使い方", "運用", "出力",
    ]);
    const MIN_TERM_LENGTH = 3;

    const mappings: TermMapping[] = [];
    const seen = new Set<string>();
    for (const other of allEntries) {
      if (other.id === entry.id) continue;
      // タグのみを用語候補にする（カテゴリ末端は汎用的すぎることが多い）
      for (const kw of other.tags) {
        if (!kw || kw.length < MIN_TERM_LENGTH || seen.has(kw)) continue;
        if (STOP_WORDS.has(kw)) continue;
        if (entry.tags.includes(kw)) continue;
        // 本文中に含まれているかチェック（コードブロック外のみ）
        const textOnly = entry.answer.replace(/```[\s\S]*?```/g, "");
        if (textOnly.includes(kw) || entry.question.includes(kw)) {
          seen.add(kw);
          mappings.push({ term: kw, targetId: other.id });
        }
      }
    }
    return mappings;
  }, [entry, allEntries]);

  // このエントリの親（sourceId が設定されている場合）
  const parentEntry = useMemo(() => {
    if (!entry.sourceId) return null;
    return allEntries.find((e) => e.id === entry.sourceId) ?? null;
  }, [entry.sourceId, allEntries]);

  return (
    <div className="qa-display">
      {/* 親エントリへのリンク */}
      {parentEntry && entry.relationType && (
        <div className="qa-source-banner">
          <span className="qa-source-label">
            {RELATION_LABELS[entry.relationType].icon}{" "}
            {RELATION_LABELS[entry.relationType].title}
          </span>
          <button
            className="qa-source-link"
            onClick={() => onNavigate(parentEntry.id)}
          >
            ← {parentEntry.question}
          </button>
        </div>
      )}

      <header className="qa-header">
        <h1 className="qa-question">{entry.question}</h1>
        <div className="qa-meta">
          <time className="qa-timestamp">{formattedDate}</time>
          <div className="qa-tags">
            {entry.tags.map((tag) => (
              <span key={tag} className="qa-tag">
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="qa-category-path">
          {entry.categoryPath.map((seg, i) => (
            <span key={i}>
              {i > 0 && <span className="qa-path-sep"> / </span>}
              <span className="qa-path-seg">{seg}</span>
            </span>
          ))}
        </div>
      </header>

      {/* 生成された子エントリのサジェスト（プレビュー付き） */}
      {hasChildren && (
        <div className="qa-children">
          {(Object.entries(childEntries) as [RelationType, QAEntry[]][]).map(
            ([type, entries]) =>
              entries.length > 0 && (
                <ChildEntriesSection
                  key={type}
                  type={type}
                  entries={entries}
                  theme={theme}
                  onNavigate={onNavigate}
                  allEntries={allEntries}
                />
              )
          )}
        </div>
      )}

      {termLinks.length > 0 && (
        <div className="qa-term-links">
          <h3 className="qa-section-title">関連する用語</h3>
          <div className="qa-term-list">
            {termLinks.map((link) => (
              <button
                key={link.targetId + link.term}
                className="qa-term-chip"
                onClick={() => onNavigate(link.targetId)}
                title={link.targetQuestion}
              >
                {link.term}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="qa-answer">
        <MarkdownRenderer
          content={entry.answer}
          theme={theme}
          termMappings={termMappings}
          onNavigate={onNavigate}
        />
      </div>

      <NoteEditor
        entryId={entry.id}
        content={noteContent}
        updatedAt={noteUpdatedAt}
        onChange={onNoteChange}
      />

      {relatedEntries.length > 0 && (
        <footer className="qa-related">
          <h3 className="qa-section-title">関連するエントリ</h3>
          <ul className="qa-related-list">
            {relatedEntries.map((rel) => (
              <li key={rel.id}>
                <button
                  className="qa-related-link"
                  onClick={() => onNavigate(rel.id)}
                >
                  <span className="qa-related-q">{rel.question}</span>
                  <span className="qa-related-reason">{rel.reason}</span>
                </button>
              </li>
            ))}
          </ul>
        </footer>
      )}
    </div>
  );
}

/** 回答の冒頭を抽出（Markdownヘッダーやコードブロックをスキップ） */
function extractPreview(answer: string, maxLen = 150): string {
  const lines = answer.split("\n");
  const textLines: string[] = [];
  let inCode = false;
  for (const line of lines) {
    if (line.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    if (/^#{1,6}\s/.test(line)) continue;
    if (line.startsWith("> ")) continue;
    if (line.trim() === "---") continue;
    const cleaned = line
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .trim();
    if (cleaned) textLines.push(cleaned);
    if (textLines.join(" ").length > maxLen) break;
  }
  const text = textLines.join(" ");
  return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
}

function ChildEntriesSection({
  type,
  entries,
  theme: _theme,
  onNavigate,
}: {
  type: RelationType;
  entries: QAEntry[];
  theme: "light" | "dark";
  onNavigate: (id: string) => void;
  allEntries: QAEntry[];
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className={`qa-children-group qa-children-${type}`}>
      <h3 className="qa-children-title">
        {RELATION_LABELS[type].icon} {RELATION_LABELS[type].title}
        <span className="qa-children-count">{entries.length}</span>
      </h3>
      <div className="qa-children-cards">
        {entries.map((e) => {
          const isExpanded = expandedId === e.id;
          const preview = extractPreview(e.answer);
          return (
            <div key={e.id} className="qa-child-card">
              <button
                className="qa-child-card-header"
                onClick={() => setExpandedId(isExpanded ? null : e.id)}
              >
                <span className="qa-child-card-title">{e.question}</span>
                <span className={`qa-child-card-arrow ${isExpanded ? "open" : ""}`}>
                  ▶
                </span>
              </button>
              <p className="qa-child-card-preview">{preview}</p>
              {isExpanded && (
                <div className="qa-child-card-detail">
                  <div className="qa-child-card-tags">
                    {e.tags.map((t) => (
                      <span key={t} className="qa-tag">{t}</span>
                    ))}
                  </div>
                  <button
                    className="qa-child-card-go"
                    onClick={() => onNavigate(e.id)}
                  >
                    記事を読む →
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
