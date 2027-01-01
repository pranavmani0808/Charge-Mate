import type { ReactNode } from "react";
import { format, isToday, isTomorrow } from "date-fns";

export const PageTitle = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-7 border-b border-border pb-6">
    <h1 className="text-3xl font-semibold">{title}</h1>
    {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
  </div>
);

/** Loading, error and empty states for a list, so none of them looks like the others. */
export function ListState({
  query,
  empty,
  children,
}: {
  query: {
    isPending: boolean;
    isError: boolean;
    refetch: () => unknown;
    data?: unknown[] | undefined;
  };
  empty: ReactNode;
  children: ReactNode;
}) {
  if (query.isPending)
    return (
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        Loading…
      </p>
    );
  if (query.isError && !query.data)
    return (
      <p role="alert" className="mt-4 text-sm">
        Could not load this.{" "}
        <button
          type="button"
          className="font-medium underline"
          onClick={() => void query.refetch()}
        >
          Try again
        </button>
      </p>
    );
  if (!query.data?.length) return <div className="mt-4 text-sm text-muted-foreground">{empty}</div>;
  return <>{children}</>;
}

export const when = (iso: string) => {
  const d = new Date(iso);
  const time = format(d, "h:mm a");
  return isToday(d)
    ? `today, ${time}`
    : isTomorrow(d)
      ? `tomorrow, ${time}`
      : `${format(d, "d MMM")}, ${time}`;
};
