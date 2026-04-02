import { useState, useCallback } from "react";

interface Props {
  entryId: string;
  content: string;
  updatedAt: string | null;
  onChange: (entryId: string, content: string) => void;
}

export function NoteEditor({ entryId, content, updatedAt, onChange }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(content);

  const startEditing = useCallback(() => {
    setDraft(content);
    setIsEditing(true);
  }, [content]);

  const save = useCallback(() => {
    onChange(entryId, draft);
    setIsEditing(false);
  }, [entryId, draft, onChange]);

  const cancel = useCallback(() => {
    setDraft(content);
    setIsEditing(false);
  }, [content]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        cancel();
      }
      // Cmd+Enter で保存
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        save();
      }
    },
    [cancel, save]
  );

  const formattedDate = updatedAt
    ? new Date(updatedAt).toLocaleDateString("ja-JP", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="note-editor">
      <div className="note-header">
        <span className="note-title">メモ</span>
        {formattedDate && !isEditing && (
          <span className="note-date">更新: {formattedDate}</span>
        )}
        {isEditing && (
          <span className="note-hint">⌘+Enter で保存 / Esc でキャンセル</span>
        )}
      </div>

      {isEditing ? (
        <div className="note-edit-area">
          <textarea
            className="note-textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="自分用のメモを書く..."
            autoFocus
            rows={6}
          />
          <div className="note-actions">
            <button className="note-btn note-btn-save" onClick={save}>
              保存
            </button>
            <button className="note-btn note-btn-cancel" onClick={cancel}>
              キャンセル
            </button>
          </div>
        </div>
      ) : content ? (
        <div className="note-content" onClick={startEditing}>
          {content.split("\n").map((line, i) => (
            <p key={i}>{line || "\u00A0"}</p>
          ))}
        </div>
      ) : (
        <button className="note-add-btn" onClick={startEditing}>
          + メモを追加
        </button>
      )}
    </div>
  );
}
