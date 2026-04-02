import { useState, useCallback, useRef } from "react";
import type { QAEntry } from "../../types/qa";
import {
  runClaude,
  buildSplitPrompt,
  buildPrerequisitePrompt,
  buildExercisePrompt,
  buildFreePrompt,
} from "../../utils/claudeRunner";
import "./AiCommandBar.css";

interface Props {
  entry: QAEntry | null;
  allEntries: QAEntry[];
  dataFilePath: string;
  onNavigate: (id: string) => void;
}

type Status = "idle" | "running" | "success" | "error";

interface AddedEntry {
  id: string;
  question: string;
}

export function AiCommandBar({
  entry,
  allEntries,
  dataFilePath,
  onNavigate,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [output, setOutput] = useState("");
  const [addedEntries, setAddedEntries] = useState<AddedEntry[]>([]);
  const beforeIdsRef = useRef<Set<string>>(new Set());

  const runCommand = useCallback(
    async (prompt: string) => {
      setStatus("running");
      setOutput("");
      setAddedEntries([]);

      // 実行前のIDを記録
      beforeIdsRef.current = new Set(allEntries.map((e) => e.id));

      const result = await runClaude(prompt);

      if (result.success) {
        setStatus("success");
        setOutput(result.output);

        // 3秒待ってからデータを再読み込みして差分検出
        setTimeout(async () => {
          try {
            const { readTextFile, BaseDirectory } = await import(
              "@tauri-apps/plugin-fs"
            );
            const content = await readTextFile(".learning-display/data.json", {
              baseDir: BaseDirectory.Home,
            });
            const data = JSON.parse(content);
            const newEntries: AddedEntry[] = data.entries
              .filter(
                (e: QAEntry) => !beforeIdsRef.current.has(e.id)
              )
              .map((e: QAEntry) => ({ id: e.id, question: e.question }));

            if (newEntries.length > 0) {
              setAddedEntries(newEntries);
            }
          } catch {
            // ignore
          }
        }, 3000);
      } else {
        setStatus("error");
        setOutput(result.error ?? "Unknown error");
      }
    },
    [allEntries]
  );

  const handleSplit = useCallback(() => {
    if (!entry) return;
    runCommand(
      buildSplitPrompt(entry.id, entry.question, entry.answer, dataFilePath)
    );
  }, [entry, dataFilePath, runCommand]);

  const handlePrerequisite = useCallback(() => {
    if (!entry) return;
    runCommand(
      buildPrerequisitePrompt(entry.id, entry.question, entry.answer, dataFilePath)
    );
  }, [entry, dataFilePath, runCommand]);

  const handleExercise = useCallback(() => {
    if (!entry) return;
    runCommand(
      buildExercisePrompt(entry.id, entry.question, entry.answer, dataFilePath)
    );
  }, [entry, dataFilePath, runCommand]);

  const handleFreeCommand = useCallback(() => {
    if (!instruction.trim()) return;
    const context = entry
      ? { id: entry.id, question: entry.question, answer: entry.answer }
      : null;
    runCommand(buildFreePrompt(instruction, context, dataFilePath));
    setInstruction("");
  }, [instruction, entry, dataFilePath, runCommand]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleFreeCommand();
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    },
    [handleFreeCommand]
  );

  if (!isOpen) {
    return (
      <button
        className="ai-toggle-btn"
        onClick={() => setIsOpen(true)}
        title="AI アシスタント"
      >
        AI
      </button>
    );
  }

  return (
    <div className="ai-command-bar">
      <div className="ai-header">
        <span className="ai-title">AI アシスタント (Claude Code)</span>
        <button className="ai-close" onClick={() => setIsOpen(false)}>
          ×
        </button>
      </div>

      {entry && (
        <div className="ai-quick-actions">
          <button
            className="ai-action-btn"
            onClick={handleSplit}
            disabled={status === "running"}
          >
            分割して詳しく
          </button>
          <button
            className="ai-action-btn"
            onClick={handlePrerequisite}
            disabled={status === "running"}
          >
            前提知識を生成
          </button>
          <button
            className="ai-action-btn"
            onClick={handleExercise}
            disabled={status === "running"}
          >
            練習問題を生成
          </button>
        </div>
      )}

      <div className="ai-input-area">
        <textarea
          className="ai-input"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="自由に指示を入力... (⌘+Enter で実行)"
          rows={3}
          disabled={status === "running"}
        />
        <button
          className="ai-run-btn"
          onClick={handleFreeCommand}
          disabled={status === "running" || !instruction.trim()}
        >
          {status === "running" ? "実行中..." : "実行"}
        </button>
      </div>

      {status === "running" && (
        <div className="ai-status running">
          <div className="ai-spinner" />
          Claude Code を実行中...
        </div>
      )}

      {status === "success" && (
        <div className="ai-status success">
          {addedEntries.length > 0 && (
            <div className="ai-added">
              <div className="ai-added-title">
                {addedEntries.length}件のエントリが追加されました
              </div>
              <ul className="ai-added-list">
                {addedEntries.map((e) => (
                  <li key={e.id}>
                    <button
                      className="ai-added-link"
                      onClick={() => onNavigate(e.id)}
                    >
                      {e.question}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {output && (
            <details className="ai-output-details">
              <summary>実行ログ</summary>
              <div className="ai-output">{output.slice(0, 800)}</div>
            </details>
          )}
        </div>
      )}

      {status === "error" && (
        <div className="ai-status error">
          <strong>エラー:</strong> {output}
        </div>
      )}
    </div>
  );
}
