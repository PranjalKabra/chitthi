export default function BoxLoading() {
  return (
    <main className="min-h-screen bg-paper">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-3 w-28 rounded bg-line" />
            <div className="h-8 w-48 rounded bg-line" />
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-28 rounded-full bg-line" />
            <div className="h-8 w-20 rounded-full bg-line" />
          </div>
        </div>
        <div className="h-28 rounded-3xl border border-line bg-card" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="h-20 rounded-2xl border border-line bg-card" />
          <div className="h-20 rounded-2xl border border-line bg-card" />
        </div>
        <div className="h-44 rounded-3xl border border-line bg-card" />
      </div>
    </main>
  );
}
