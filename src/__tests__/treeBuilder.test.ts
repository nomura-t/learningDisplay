import { describe, it, expect } from "vitest";
import { buildTree, countEntries, filterTree } from "../utils/treeBuilder";
import type { QAEntry } from "../types/qa";

function makeEntry(overrides: Partial<QAEntry> = {}): QAEntry {
  return {
    id: crypto.randomUUID(),
    question: "Test question",
    answer: "Test answer",
    tags: [],
    categoryPath: ["Root"],
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

describe("buildTree", () => {
  it("builds an empty tree from no entries", () => {
    const tree = buildTree([]);
    expect(tree.name).toBe("Root");
    expect(tree.children).toHaveLength(0);
    expect(tree.entries).toHaveLength(0);
  });

  it("groups entries by categoryPath", () => {
    const entries = [
      makeEntry({ categoryPath: ["Rust", "メモリ管理", "所有権"] }),
      makeEntry({ categoryPath: ["Rust", "メモリ管理", "ライフタイム"] }),
      makeEntry({ categoryPath: ["TypeScript", "型システム"] }),
    ];
    const tree = buildTree(entries);
    expect(tree.children).toHaveLength(2); // Rust, TypeScript
    const rust = tree.children.find((c) => c.name === "Rust");
    expect(rust).toBeDefined();
    expect(rust!.children).toHaveLength(1); // メモリ管理
    const mem = rust!.children[0];
    expect(mem.name).toBe("メモリ管理");
    expect(mem.children).toHaveLength(2); // 所有権, ライフタイム
  });

  it("sorts children alphabetically", () => {
    const entries = [
      makeEntry({ categoryPath: ["C"] }),
      makeEntry({ categoryPath: ["A"] }),
      makeEntry({ categoryPath: ["B"] }),
    ];
    const tree = buildTree(entries);
    expect(tree.children.map((c) => c.name)).toEqual(["A", "B", "C"]);
  });
});

describe("countEntries", () => {
  it("counts entries recursively", () => {
    const entries = [
      makeEntry({ categoryPath: ["Rust", "A"] }),
      makeEntry({ categoryPath: ["Rust", "B"] }),
      makeEntry({ categoryPath: ["Rust", "B", "C"] }),
    ];
    const tree = buildTree(entries);
    const rust = tree.children.find((c) => c.name === "Rust")!;
    expect(countEntries(rust)).toBe(3);
  });
});

describe("filterTree", () => {
  it("filters entries by question text", () => {
    const entries = [
      makeEntry({ question: "所有権とは", categoryPath: ["Rust"] }),
      makeEntry({ question: "Promise", categoryPath: ["JS"] }),
    ];
    const tree = buildTree(entries);
    const filtered = filterTree(tree, "所有権");
    expect(filtered).not.toBeNull();
    expect(filtered!.children).toHaveLength(1);
    expect(filtered!.children[0].name).toBe("Rust");
  });

  it("returns null when no match", () => {
    const entries = [makeEntry({ question: "Hello", categoryPath: ["A"] })];
    const tree = buildTree(entries);
    const filtered = filterTree(tree, "ZZZZZ");
    expect(filtered).toBeNull();
  });

  it("filters by tag", () => {
    const entries = [
      makeEntry({ question: "A", tags: ["所有権"], categoryPath: ["Rust"] }),
      makeEntry({ question: "B", tags: ["Promise"], categoryPath: ["JS"] }),
    ];
    const tree = buildTree(entries);
    const filtered = filterTree(tree, "所有権");
    expect(filtered).not.toBeNull();
    expect(countEntries(filtered!)).toBe(1);
  });
});
