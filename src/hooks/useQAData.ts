import { useState, useEffect, useCallback, useRef } from "react";
import type { QADataFile } from "../types/qa";
import { loadQAData } from "../utils/dataLoader";

export function useQAData() {
  const [data, setData] = useState<QADataFile>({
    version: 1,
    entries: [],
    lastUpdated: "",
  });
  const [loading, setLoading] = useState(true);
  const lastUpdatedRef = useRef<string>("");

  const reload = useCallback(async () => {
    try {
      const loaded = await loadQAData();
      if (loaded.lastUpdated !== lastUpdatedRef.current) {
        lastUpdatedRef.current = loaded.lastUpdated;
        setData(loaded);
      }
    } catch (err) {
      console.error("Failed to load QA data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    reload();
  }, [reload]);

  // File watcher (preferred) with polling fallback
  useEffect(() => {
    let unwatchFn: (() => void) | null = null;
    let fallbackInterval: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;

    async function startWatching() {
      try {
        const { watch, BaseDirectory } = await import("@tauri-apps/plugin-fs");
        const unwatch = await watch(
          ".learning-display",
          () => { if (!cancelled) reload(); },
          { baseDir: BaseDirectory.Home, delayMs: 500 }
        );
        if (!cancelled) {
          unwatchFn = unwatch;
        } else {
          unwatch();
        }
      } catch {
        // ファイルウォッチャー利用不可の場合、ポーリングにフォールバック
        if (!cancelled) {
          fallbackInterval = setInterval(() => reload(), 3000);
        }
      }
    }

    startWatching();

    return () => {
      cancelled = true;
      unwatchFn?.();
      if (fallbackInterval) clearInterval(fallbackInterval);
    };
  }, [reload]);

  return {
    entries: data.entries,
    loading,
    reload,
  };
}
