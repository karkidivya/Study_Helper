export default function Loading() {
  return (
    <div className="container animate-pulse py-12" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-80 rounded-lg bg-muted" />
      <div className="mt-3 h-5 w-96 max-w-full rounded bg-muted" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-52 rounded-xl bg-muted" />)}
      </div>
    </div>
  );
}
