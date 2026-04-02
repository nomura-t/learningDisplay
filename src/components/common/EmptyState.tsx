export function EmptyState({ hasEntries }: { hasEntries: boolean }) {
  return (
    <div className="empty-state">
      {hasEntries ? (
        <>
          <div className="empty-state-icon">←</div>
          <h2>質問を選択してください</h2>
          <p>左のツリーから閲覧したい質問をクリックしてください</p>
        </>
      ) : (
        <>
          <div className="empty-state-icon">?</div>
          <h2>まだ質問がありません</h2>
          <p>Claude Code で質問すると、ここに表示されます</p>
          <code className="empty-state-code">~/.learning-display/data.json</code>
        </>
      )}
    </div>
  );
}
