export default function ComposeLoading() {
  return (
    <main className="min-h-screen bg-paper">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6 animate-pulse">
        <div className="h-4 w-32 rounded bg-line" />
        <div className="h-24 rounded-3xl border border-line bg-card" />
        <div className="h-80 rounded-3xl border border-line bg-card" />
      </div>
    </main>
  );
}
