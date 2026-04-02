import { useState, useMemo, useEffect, useRef } from "react";
import { useQAData } from "./hooks/useQAData";
import { useTheme } from "./hooks/useTheme";
import { useNavHistory } from "./hooks/useNavHistory";
import { useNotes } from "./hooks/useNotes";
import { useActiveRecall } from "./hooks/useActiveRecall";
import { useJournal } from "./hooks/useJournal";
import { useSettings } from "./hooks/useSettings";
import { buildTree, filterTree } from "./utils/treeBuilder";
import { Sidebar } from "./components/layout/Sidebar";
import { NavBar } from "./components/layout/NavBar";
import { QADisplay } from "./components/display/QADisplay";
import { KnowledgeGraph } from "./components/graph/KnowledgeGraph";
import { EmptyState } from "./components/common/EmptyState";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { BottomPanel } from "./components/recall/BottomPanel";
import { RecallQuiz } from "./components/recall/RecallQuiz";
import { MemoDetailView } from "./components/recall/MemoDetailView";
import { ReviewListView } from "./components/recall/ReviewListView";
import "./styles/variables.css";
import "./App.css";

export default function App() {
  // --- Data ---
  const { entries, loading } = useQAData();
  const [homeDir, setHomeDir] = useState("/Users/tetsu");
  useEffect(() => {
    import("@tauri-apps/api/path").then(({ homeDir: getHomeDir }) =>
      getHomeDir().then(setHomeDir).catch(() => {})
    );
  }, []);
  const dataFilePath = `${homeDir}/.learning-display/data.json`;

  // --- New entry detection ---
  const knownIdsRef = useRef<Set<string>>(new Set());
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (entries.length === 0) return;
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const recentIds = new Set(
      entries.filter((e) => now - new Date(e.timestamp).getTime() < dayMs).map((e) => e.id)
    );
    if (knownIdsRef.current.size > 0) {
      entries.forEach((e) => { if (!knownIdsRef.current.has(e.id)) recentIds.add(e.id); });
    }
    knownIdsRef.current = new Set(entries.map((e) => e.id));
    setNewIds(recentIds);
  }, [entries]);

  // --- Hooks ---
  const { theme, toggleTheme } = useTheme();
  const { settings, setContentWidth, setPanelPosition } = useSettings();
  const [searchQuery, setSearchQuery] = useState("");
  const nav = useNavHistory();
  const notes = useNotes();
  const recall = useActiveRecall(dataFilePath);
  const journal = useJournal(dataFilePath);

  // --- Derived data ---
  const tree = useMemo(() => buildTree(entries), [entries]);
  const displayTree = useMemo(() => {
    if (!searchQuery.trim()) return tree;
    return filterTree(tree, searchQuery.trim()) ?? { name: "Root", path: [], children: [], entries: [] };
  }, [tree, searchQuery]);
  const entryMap = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const selectedEntry = nav.currentId ? entryMap.get(nav.currentId) ?? null : null;
  const activeMemo = nav.memoId ? recall.getMemo(nav.memoId) : null;

  // --- Scroll reset ---
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [nav.currentId]);

  if (loading) {
    return <div className="app-loading"><div className="loading-spinner" /></div>;
  }

  return (
    <div className="app">
      <Sidebar
        entries={entries}
        displayTree={displayTree}
        currentId={nav.currentId}
        viewMode={nav.viewMode}
        theme={theme}
        dueCount={recall.dueCount}
        newIds={newIds}
        onToggleTheme={toggleTheme}
        onNavigate={nav.navigateTo}
        onNavigateToView={nav.navigateToView}
        hasNote={notes.hasNote}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="main-content">
        <NavBar
          viewMode={nav.viewMode}
          dueCount={recall.dueCount}
          selectedEntry={selectedEntry}
          allEntries={entries}
          dataFilePath={dataFilePath}
          contentWidth={settings.contentWidth}
          canGoBack={nav.canGoBack}
          canGoForward={nav.canGoForward}
          onGoBack={nav.goBack}
          onGoForward={nav.goForward}
          onNavigateToView={nav.navigateToView}
          onNavigate={nav.navigateTo}
          onContentWidthChange={setContentWidth}
        />

        {nav.viewMode === "graph" ? (
          <ErrorBoundary>
            <KnowledgeGraph entries={entries} currentId={nav.currentId} onNavigate={nav.navigateTo} theme={theme} />
          </ErrorBoundary>
        ) : nav.viewMode === "review-list" ? (
          <div className="main-scroll">
            <ReviewListView memos={recall.memos} allEntries={entries}
              onViewDetail={(id) => nav.navigateToView("memo-detail", id)}
              onStartReview={(id) => nav.navigateToView("review-quiz", id)}
              onDelete={recall.deleteMemo} />
          </div>
        ) : nav.viewMode === "review-quiz" && activeMemo ? (
          <div className="main-scroll">
            <RecallQuiz memo={activeMemo} allEntries={entries}
              onSubmitReview={recall.submitReview}
              onNavigate={nav.navigateTo}
              onClose={() => nav.navigateToView("review-list")} />
          </div>
        ) : nav.viewMode === "memo-detail" && activeMemo ? (
          <div className="main-scroll">
            <MemoDetailView memo={activeMemo} allEntries={entries}
              onNavigate={nav.navigateTo}
              onStartReview={() => nav.navigateToView("review-quiz", activeMemo.id)}
              onClose={() => nav.navigateToView("review-list")} />
          </div>
        ) : (
          <div className={`content-area content-area-${settings.panelPosition}`}>
            <div className="main-scroll" ref={scrollRef}>
              {selectedEntry ? (
                <ErrorBoundary>
                  <QADisplay entry={selectedEntry} allEntries={entries} theme={theme}
                    onNavigate={nav.navigateTo}
                    noteContent={notes.getNote(selectedEntry.id)}
                    noteUpdatedAt={notes.getNoteUpdatedAt(selectedEntry.id)}
                    onNoteChange={notes.updateNote} />
                </ErrorBoundary>
              ) : (
                <EmptyState hasEntries={entries.length > 0} />
              )}
            </div>
            <BottomPanel allEntries={entries} dataFilePath={dataFilePath}
              panelPosition={settings.panelPosition}
              onTogglePosition={() => setPanelPosition(settings.panelPosition === "bottom" ? "right" : "bottom")}
              memos={recall.memos}
              onSubmitMemo={recall.addMemo}
              onDeleteMemo={recall.deleteMemo}
              onStartReview={(id) => nav.navigateToView("review-quiz", id)}
              journalEntries={journal.entries}
              onSubmitJournal={journal.addEntry}
              onAcceptSuggestion={journal.acceptSuggestion}
              onDeleteJournal={journal.deleteEntry}
              onNavigate={nav.navigateTo}
              onViewMemoDetail={(id) => nav.navigateToView("memo-detail", id)} />
          </div>
        )}
      </main>
    </div>
  );
}
