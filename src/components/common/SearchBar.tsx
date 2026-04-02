import { useState, useMemo, useRef, useEffect } from "react";
import type { QAEntry } from "../../types/qa";

interface Props {
  value: string;
  onChange: (value: string) => void;
  entries?: QAEntry[];
  onSelect?: (id: string) => void;
}

interface SearchResult {
  entry: QAEntry;
  matchType: "title" | "tag" | "content";
  snippet: string;
}

function searchEntries(entries: QAEntry[], query: string): SearchResult[] {
  if (!query.trim() || query.length < 2) return [];
  const lower = query.toLowerCase();
  const results: SearchResult[] = [];
  const seen = new Set<string>();

  // タイトルマッチ（優先度高）
  for (const entry of entries) {
    if (entry.question.toLowerCase().includes(lower)) {
      seen.add(entry.id);
      results.push({
        entry,
        matchType: "title",
        snippet: entry.question,
      });
    }
  }

  // タグマッチ
  for (const entry of entries) {
    if (seen.has(entry.id)) continue;
    if (entry.tags.some((t) => t.toLowerCase().includes(lower))) {
      seen.add(entry.id);
      const matchedTag = entry.tags.find((t) => t.toLowerCase().includes(lower));
      results.push({
        entry,
        matchType: "tag",
        snippet: `タグ: ${matchedTag}`,
      });
    }
  }

  // 本文マッチ
  for (const entry of entries) {
    if (seen.has(entry.id)) continue;
    const idx = entry.answer.toLowerCase().indexOf(lower);
    if (idx !== -1) {
      seen.add(entry.id);
      const start = Math.max(0, idx - 20);
      const end = Math.min(entry.answer.length, idx + query.length + 40);
      let snippet = entry.answer.slice(start, end).replace(/\n/g, " ");
      if (start > 0) snippet = "…" + snippet;
      if (end < entry.answer.length) snippet += "…";
      results.push({
        entry,
        matchType: "content",
        snippet,
      });
    }
  }

  return results.slice(0, 10);
}

export function SearchBar({ value, onChange, entries, onSelect }: Props) {
  const [isFocused, setIsFocused] = useState(false);
  const [debouncedValue, setDebouncedValue] = useState(value);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedValue(value), 150);
    return () => clearTimeout(id);
  }, [value]);

  const results = useMemo(
    () => (entries ? searchEntries(entries, debouncedValue) : []),
    [entries, debouncedValue]
  );

  const showDropdown = isFocused && value.length >= 2 && results.length > 0;

  // 外側クリックで閉じる
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="search-wrap" ref={wrapRef}>
      <div className="search-bar">
        <span className="search-icon">&#x1F50D;</span>
        <input
          type="text"
          className="search-input"
          placeholder="タイトル・タグ・本文を検索..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
        />
        {value && (
          <button className="search-clear" onClick={() => onChange("")}>
            ×
          </button>
        )}
      </div>
      {showDropdown && (
        <div className="search-dropdown">
          {results.map((r) => (
            <button
              key={r.entry.id}
              className="search-result"
              onClick={() => {
                onSelect?.(r.entry.id);
                setIsFocused(false);
              }}
            >
              <span className="search-result-title">{r.entry.question}</span>
              <span className={`search-result-type search-result-${r.matchType}`}>
                {r.matchType === "title" ? "タイトル" : r.matchType === "tag" ? "タグ" : "本文"}
              </span>
              {r.matchType !== "title" && (
                <span className="search-result-snippet">{r.snippet}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
