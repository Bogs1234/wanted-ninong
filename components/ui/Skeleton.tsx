/** Grey placeholder blocks while a list loads. Pulses only when motion is welcome. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-xl bg-line/70 motion-reduce:animate-none ${className}`} />;
}

/** Rows like the member / ninong cards: round picture + two lines. */
export function ListSkeleton({ rows = 3, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-[18px] border-2 border-line bg-white px-3 py-3">
          <Skeleton className="h-11 w-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Feed posts: header line + photo block. */
export function PostSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading sightings" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-[22px] border-2 border-line bg-white p-3">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
          </div>
          <Skeleton className="mt-2.5 h-[200px] rounded-2xl" />
        </div>
      ))}
    </div>
  );
}
