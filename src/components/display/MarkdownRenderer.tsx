import { useEffect, useState, useCallback } from "react";
import type { BundledLanguage } from "shiki";
import { MermaidDiagram } from "./MermaidDiagram";

export interface TermMapping {
  term: string;
  targetId: string;
}

interface Props {
  content: string;
  theme: "light" | "dark";
  termMappings?: TermMapping[];
  onNavigate?: (id: string) => void;
}

type Block =
  | { type: "html"; html: string }
  | { type: "mermaid"; chart: string };

export function MarkdownRenderer({
  content,
  theme,
  termMappings,
  onNavigate,
}: Props) {
  const [blocks, setBlocks] = useState<Block[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      const { codeToHtml } = await import("shiki");
      const parsed = await markdownToBlocks(
        content,
        codeToHtml,
        theme === "dark",
        termMappings ?? []
      );
      if (!cancelled) {
        setBlocks(parsed);
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [content, theme, termMappings]);

  // data-entry-link クリックをインターセプト
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest("[data-entry-link]") as HTMLElement | null;
      if (link && onNavigate) {
        e.preventDefault();
        const id = link.getAttribute("data-entry-link");
        if (id) onNavigate(id);
      }
    },
    [onNavigate]
  );

  if (blocks.length === 0) {
    return <div className="markdown-body markdown-loading">Loading...</div>;
  }

  return (
    <div className="markdown-body" onClick={handleClick}>
      {blocks.map((block, i) =>
        block.type === "mermaid" ? (
          <MermaidDiagram key={i} chart={block.chart} theme={theme} />
        ) : (
          <div key={i} dangerouslySetInnerHTML={{ __html: block.html }} />
        )
      )}
    </div>
  );
}

type CodeToHtmlFn = (
  code: string,
  options: { lang: BundledLanguage | "text"; theme: string }
) => Promise<string>;

async function markdownToBlocks(
  markdown: string,
  codeToHtml: CodeToHtmlFn,
  isDark: boolean,
  terms: TermMapping[]
): Promise<Block[]> {
  const shikiTheme = isDark ? "github-dark" : "github-light";
  const lines = markdown.split("\n");
  const blocks: Block[] = [];
  const htmlParts: string[] = [];

  const inlineFn = (text: string) => inlineMarkdown(text, terms);

  function flushHtml() {
    if (htmlParts.length > 0) {
      blocks.push({ type: "html", html: htmlParts.join("\n") });
      htmlParts.length = 0;
    }
  }

  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const codeMatch = line.match(/^```(\w*)/);
    if (codeMatch) {
      const lang = codeMatch[1] || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;

      if (lang === "mermaid") {
        flushHtml();
        blocks.push({ type: "mermaid", chart: codeLines.join("\n") });
        continue;
      }

      try {
        const highlighted = await codeToHtml(codeLines.join("\n"), {
          lang: lang as BundledLanguage,
          theme: shikiTheme,
        });
        htmlParts.push(highlighted);
      } catch {
        htmlParts.push(
          `<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(codeLines.join("\n"))}</code></pre>`
        );
      }
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      htmlParts.push(`<h${level}>${inlineFn(headingMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    if (/^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim())) {
      htmlParts.push("<hr />");
      i++;
      continue;
    }

    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) {
        quoteLines.push(lines[i].slice(2));
        i++;
      }
      htmlParts.push(
        `<blockquote><p>${inlineFn(quoteLines.join("\n"))}</p></blockquote>`
      );
      continue;
    }

    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\|?[\s-:|]+\|/.test(lines[i + 1])
    ) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].includes("|")) {
        tableLines.push(lines[i]);
        i++;
      }
      htmlParts.push(parseTable(tableLines, terms));
      continue;
    }

    if (/^(\s*)[-*+]\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^(\s*)[-*+]\s+/.test(lines[i])) {
        listItems.push(lines[i].replace(/^(\s*)[-*+]\s+/, ""));
        i++;
      }
      htmlParts.push(
        "<ul>" +
          listItems.map((li) => `<li>${inlineFn(li)}</li>`).join("") +
          "</ul>"
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        listItems.push(lines[i].replace(/^\d+\.\s+/, ""));
        i++;
      }
      htmlParts.push(
        "<ol>" +
          listItems.map((li) => `<li>${inlineFn(li)}</li>`).join("") +
          "</ol>"
      );
      continue;
    }

    if (line.trim() === "") {
      i++;
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith("```") &&
      !lines[i].startsWith("> ") &&
      !/^[-*+]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      htmlParts.push(`<p>${inlineFn(paraLines.join("\n"))}</p>`);
    }
  }

  flushHtml();
  return blocks;
}

function inlineMarkdown(text: string, terms: TermMapping[]): string {
  let html = escapeHtml(text);
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2">$1</a>'
  );
  html = html.replace(/\n/g, "<br />");

  // 用語リンク挿入（長い用語を先にマッチさせる）
  if (terms.length > 0) {
    const sorted = [...terms].sort((a, b) => b.term.length - a.term.length);
    const linked = new Set<string>();
    for (const { term, targetId } of sorted) {
      if (term.length < 2) continue;
      // 既にHTMLタグ内やcode内にある場合はスキップ
      const escapedTerm = escapeRegex(escapeHtml(term));
      const regex = new RegExp(
        `(?<![\\w/>"=])${escapedTerm}(?![\\w<])`,
        "g"
      );
      // 各用語は最初の出現のみリンク化
      if (linked.has(term)) continue;
      const replacement = `<a class="term-link" data-entry-link="${targetId}" title="クリックで記事へ">${escapeHtml(term)}</a>`;
      const before = html;
      html = html.replace(regex, (_match, offset) => {
        // 最初のマッチのみ
        if (linked.has(term)) return escapeHtml(term);
        // タグ内かどうか簡易チェック
        const beforeMatch = html.slice(0, offset);
        const openTags = (beforeMatch.match(/</g) || []).length;
        const closeTags = (beforeMatch.match(/>/g) || []).length;
        if (openTags > closeTags) return escapeHtml(term);
        linked.add(term);
        return replacement;
      });
      if (before !== html) linked.add(term);
    }
  }

  return html;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseTable(lines: string[], terms: TermMapping[]): string {
  const inlineFn = (t: string) => inlineMarkdown(t, terms);
  const parseRow = (line: string) =>
    line
      .split("|")
      .map((c) => c.trim())
      .filter((c) => c !== "");

  const headers = parseRow(lines[0]);
  const rows = lines.slice(2).map(parseRow);

  const thead =
    "<thead><tr>" +
    headers.map((h) => `<th>${inlineFn(h)}</th>`).join("") +
    "</tr></thead>";
  const tbody =
    "<tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" +
          row.map((c) => `<td>${inlineFn(c)}</td>`).join("") +
          "</tr>"
      )
      .join("") +
    "</tbody>";

  return `<table>${thead}${tbody}</table>`;
}
