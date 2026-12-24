/**
 * Loading skeleton for station cards.
 */
export function StationSkeleton() {
  return (
    <div className="flex min-w-0 flex-col rounded-md border bg-card p-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-1/3 bg-muted rounded" />
        <div className="h-3 w-12 bg-muted rounded" />
      </div>
      <div className="mt-3 h-5 w-2/3 bg-muted rounded" />
      <div className="mt-2 h-3 w-1/2 bg-muted rounded" />
      <div className="mt-4 flex items-center justify-between">
        <div className="h-4 w-16 bg-muted rounded" />
        <div className="h-4 w-20 bg-muted rounded" />
      </div>
      <div className="mt-auto pt-3">
        <div className="h-9 w-full bg-muted rounded" />
      </div>
    </div>
  );
}

export function StationListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <StationSkeleton key={i} />
      ))}
    </div>
  );
}
