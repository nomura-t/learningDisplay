import { useState, useEffect, useCallback, useRef } from "react";
import { loadNotes, saveNotes, type NotesData } from "../utils/notesStorage";

export function useNotes() {
  const [notes, setNotes] = useState<NotesData>({});
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadNotes().then((data) => {
      setNotes(data);
      setLoaded(true);
    });
  }, []);

  const updateNote = useCallback(
    (entryId: string, content: string) => {
      setNotes((prev) => {
        const next = { ...prev };
        if (content.trim() === "") {
          delete next[entryId];
        } else {
          next[entryId] = {
            content,
            updatedAt: new Date().toISOString(),
          };
        }

        // 500msデバウンスで保存
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
          saveNotes(next);
        }, 500);

        return next;
      });
    },
    []
  );

  const getNote = useCallback(
    (entryId: string): string => {
      return notes[entryId]?.content ?? "";
    },
    [notes]
  );

  const getNoteUpdatedAt = useCallback(
    (entryId: string): string | null => {
      return notes[entryId]?.updatedAt ?? null;
    },
    [notes]
  );

  const hasNote = useCallback(
    (entryId: string): boolean => {
      return !!notes[entryId]?.content;
    },
    [notes]
  );

  return { getNote, getNoteUpdatedAt, hasNote, updateNote, loaded };
}
