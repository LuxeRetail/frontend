export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-16">
      <div className="h-3 w-24 animate-pulse rounded bg-black/10" />
      <div className="mt-5 h-12 w-2/3 animate-pulse rounded bg-black/10" />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-black/10" />
      <div className="mt-12 grid grid-cols-2 gap-6 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-4/5 rounded bg-black/10" />
            <div className="mt-4 h-4 w-3/4 rounded bg-black/10" />
            <div className="mt-2 h-3 w-1/3 rounded bg-black/10" />
          </div>
        ))}
      </div>
    </main>
  );
}
