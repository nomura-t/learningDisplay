import { describe, it, expect } from "vitest";
import { findTermLinks, findRelatedEntries } from "../utils/linkResolver";
import type { QAEntry } from "../types/qa";

function makeEntry(overrides: Partial<QAEntry> = {}): QAEntry {
  return {
    id: crypto.randomUUID(),
    question: "Test",
    answer: "Test answer",
    tags: [],
    categoryPath: ["Root"],
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

describe("findTermLinks", () => {
  it("finds term links from tags", () => {
    const entry = makeEntry({ answer: "Rustの所有権について説明します", tags: [] });
    const other = makeEntry({ question: "所有権", tags: ["所有権", "ムーブ"] });
    const links = findTermLinks(entry, [entry, other]);
    expect(links.some((l) => l.term === "所有権")).toBe(true);
  });

  it("excludes stop words", () => {
    const entry = makeEntry({ answer: "基礎的な型の概念", tags: [] });
    const other = makeEntry({ tags: ["基礎", "型"] });
    const links = findTermLinks(entry, [entry, other]);
    expect(links).toHaveLength(0);
  });

  it("excludes terms shorter than 3 chars", () => {
    const entry = makeEntry({ answer: "GoとRustの比較", tags: [] });
    const other = makeEntry({ tags: ["Go"] });
    const links = findTermLinks(entry, [entry, other]);
    expect(links).toHaveLength(0);
  });

  it("excludes self-tags", () => {
    const entry = makeEntry({ answer: "所有権の説明", tags: ["所有権"] });
    const other = makeEntry({ tags: ["所有権"] });
    const links = findTermLinks(entry, [entry, other]);
    expect(links).toHaveLength(0);
  });

  it("excludes terms inside code blocks", () => {
    const entry = makeEntry({ answer: "```rust\nlet 所有権 = 5;\n```", tags: [] });
    const other = makeEntry({ tags: ["所有権"] });
    const links = findTermLinks(entry, [entry, other]);
    expect(links).toHaveLength(0);
  });
});

describe("findRelatedEntries", () => {
  it("finds related entries by common tags", () => {
    const entry = makeEntry({ tags: ["所有権", "メモリ安全性"], categoryPath: ["A"] });
    const related = makeEntry({ tags: ["所有権", "借用"], categoryPath: ["B"] });
    const unrelated = makeEntry({ tags: ["Promise"], categoryPath: ["C"] });
    const results = findRelatedEntries(entry, [entry, related, unrelated]);
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].id).toBe(related.id);
  });

  it("excludes stop-word-only matches from tag scoring", () => {
    const entry = makeEntry({ tags: ["基礎"], categoryPath: ["A"] });
    const other = makeEntry({ tags: ["基礎"], categoryPath: ["B"] });
    const results = findRelatedEntries(entry, [entry, other]);
    // "基礎" is a stop word, so tag score is 0; may still match via categoryPath
    const hasTagReason = results.some((r) => r.reason.includes("基礎"));
    expect(hasTagReason).toBe(false);
  });

  it("ranks by common tag count", () => {
    const entry = makeEntry({ tags: ["所有権", "借用", "ライフタイム"] });
    const high = makeEntry({ tags: ["所有権", "借用"] }); // 2 common
    const low = makeEntry({ tags: ["所有権"] }); // 1 common
    const results = findRelatedEntries(entry, [entry, high, low]);
    expect(results[0].id).toBe(high.id);
  });

  it("limits to 5 results", () => {
    const entry = makeEntry({ tags: ["共通タグ"], categoryPath: ["A", "B"] });
    const others = Array.from({ length: 10 }, () =>
      makeEntry({ tags: ["共通タグ"], categoryPath: ["A", "B"] })
    );
    const results = findRelatedEntries(entry, [entry, ...others]);
    expect(results.length).toBeLessThanOrEqual(5);
  });
});
