import { useState, useEffect, useCallback, useRef } from "react";
import type { QAEntry } from "../types/qa";
import {
  loadRecallData,
  saveRecallData,
  calculateNextReviewDate,
  isDueForReview,
  type RecallData,
  type RecallEntry,
  type RecallOutput,
} from "../utils/recallStorage";

interface UseRecallReturn {
  recallData: RecallData;
  loaded: boolean;
  addOutput: (
    entryId: string,
    content: string,
    allEntries: QAEntry[]
  ) => void;
  getRecallForEntry: (entryId: string) => RecallEntry | null;
  getDueEntries: (allEntries: QAEntry[]) => DueEntry[];
  getDueCount: () => number;
  markReviewed: (entryId: string) => void;
}

export interface DueEntry {
  entryId: string;
  entry: QAEntry;
  recall: RecallEntry;
}

export function useRecall(): UseRecallReturn {
  const [recallData, setRecallData] = useState<RecallData>({});
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadRecallData().then((data) => {
      setRecallData(data);
      setLoaded(true);
    });
  }, []);

  const persistData = useCallback((data: RecallData) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveRecallData(data);
    }, 300);
  }, []);

  const findReferencedEntries = useCallback(
    (text: string, allEntries: QAEntry[]): string[] => {
      const referenced: string[] = [];
      const lowerText = text.toLowerCase();

      for (const entry of allEntries) {
        const keywords = [
          ...entry.tags,
          entry.categoryPath[entry.categoryPath.length - 1],
        ].filter(Boolean);

        for (const keyword of keywords) {
          if (keyword.length < 2) continue;
          if (lowerText.includes(keyword.toLowerCase())) {
            if (!referenced.includes(entry.id)) {
              referenced.push(entry.id);
            }
            break;
          }
        }
      }

      return referenced;
    },
    []
  );

  const addOutput = useCallback(
    (entryId: string, content: string, allEntries: QAEntry[]) => {
      const referencedEntryIds = findReferencedEntries(
        content,
        allEntries.filter((e) => e.id !== entryId)
      );

      const output: RecallOutput = {
        id: crypto.randomUUID(),
        content,
        createdAt: new Date().toISOString(),
        referencedEntryIds,
      };

      setRecallData((prev) => {
        const existing = prev[entryId];
        const currentIntervalIndex = existing ? existing.intervalIndex + 1 : 0;

        const next: RecallData = {
          ...prev,
          [entryId]: {
            outputs: [...(existing?.outputs ?? []), output],
            nextReviewDate: calculateNextReviewDate(currentIntervalIndex),
            intervalIndex: currentIntervalIndex,
            lastReviewedAt: new Date().toISOString(),
          },
        };

        persistData(next);
        return next;
      });
    },
    [findReferencedEntries, persistData]
  );

  const getRecallForEntry = useCallback(
    (entryId: string): RecallEntry | null => {
      return recallData[entryId] ?? null;
    },
    [recallData]
  );

  const getDueEntries = useCallback(
    (allEntries: QAEntry[]): DueEntry[] => {
      const due: DueEntry[] = [];

      for (const [entryId, recall] of Object.entries(recallData)) {
        if (isDueForReview(recall)) {
          const entry = allEntries.find((e) => e.id === entryId);
          if (entry) {
            due.push({ entryId, entry, recall });
          }
        }
      }

      // レビュー日が早い順にソート
      due.sort(
        (a, b) =>
          new Date(a.recall.nextReviewDate).getTime() -
          new Date(b.recall.nextReviewDate).getTime()
      );

      return due;
    },
    [recallData]
  );

  const getDueCount = useCallback((): number => {
    let count = 0;
    for (const recall of Object.values(recallData)) {
      if (isDueForReview(recall)) {
        count++;
      }
    }
    return count;
  }, [recallData]);

  const markReviewed = useCallback(
    (entryId: string) => {
      setRecallData((prev) => {
        const existing = prev[entryId];
        if (!existing) return prev;

        const nextIndex = Math.min(existing.intervalIndex + 1, 4);
        const next: RecallData = {
          ...prev,
          [entryId]: {
            ...existing,
            nextReviewDate: calculateNextReviewDate(nextIndex),
            intervalIndex: nextIndex,
            lastReviewedAt: new Date().toISOString(),
          },
        };

        persistData(next);
        return next;
      });
    },
    [persistData]
  );

  return {
    recallData,
    loaded,
    addOutput,
    getRecallForEntry,
    getDueEntries,
    getDueCount,
    markReviewed,
  };
}
