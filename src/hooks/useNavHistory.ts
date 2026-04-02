import { useState, useCallback, useEffect, useRef } from "react";

interface HistoryEntry {
  id: string | null;
  viewMode: string;
  memoId: string | null;
}

interface NavState {
  current: HistoryEntry;
  canGoBack: boolean;
  canGoForward: boolean;
}

const INITIAL: HistoryEntry = { id: null, viewMode: "content", memoId: null };

export function useNavHistory() {
  const [state, setState] = useState<NavState>({
    current: INITIAL,
    canGoBack: false,
    canGoForward: false,
  });
  const historyRef = useRef<HistoryEntry[]>([]);
  const indexRef = useRef(-1);
  const isNavRef = useRef(false);

  const sync = useCallback((entry: HistoryEntry) => {
    setState({
      current: entry,
      canGoBack: indexRef.current > 0,
      canGoForward: indexRef.current < historyRef.current.length - 1,
    });
  }, []);

  const push = useCallback(
    (entry: HistoryEntry) => {
      if (isNavRef.current) {
        isNavRef.current = false;
        sync(entry);
        return;
      }
      // 同じエントリなら追加しない
      const prev = historyRef.current[indexRef.current];
      if (
        prev &&
        prev.id === entry.id &&
        prev.viewMode === entry.viewMode &&
        prev.memoId === entry.memoId
      ) {
        return;
      }
      historyRef.current = historyRef.current.slice(0, indexRef.current + 1);
      historyRef.current.push(entry);
      indexRef.current = historyRef.current.length - 1;
      sync(entry);
    },
    [sync]
  );

  const navigateTo = useCallback(
    (id: string) => {
      push({ id, viewMode: "content", memoId: null });
    },
    [push]
  );

  const navigateToView = useCallback(
    (viewMode: string, memoId: string | null = null) => {
      push({
        id: state.current.id,
        viewMode,
        memoId,
      });
    },
    [push, state.current.id]
  );

  const goBack = useCallback(() => {
    if (indexRef.current > 0) {
      indexRef.current--;
      isNavRef.current = true;
      const entry = historyRef.current[indexRef.current];
      push(entry);
    }
  }, [push]);

  const goForward = useCallback(() => {
    if (indexRef.current < historyRef.current.length - 1) {
      indexRef.current++;
      isNavRef.current = true;
      const entry = historyRef.current[indexRef.current];
      push(entry);
    }
  }, [push]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // テキスト入力中はスキップ
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (
        (e.metaKey && e.key === "[") ||
        (e.altKey && e.key === "ArrowLeft")
      ) {
        e.preventDefault();
        goBack();
      }
      if (
        (e.metaKey && e.key === "]") ||
        (e.altKey && e.key === "ArrowRight")
      ) {
        e.preventDefault();
        goForward();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goBack, goForward]);

  return {
    currentId: state.current.id,
    viewMode: state.current.viewMode,
    memoId: state.current.memoId,
    navigateTo,
    navigateToView,
    goBack,
    goForward,
    canGoBack: state.canGoBack,
    canGoForward: state.canGoForward,
  };
}
