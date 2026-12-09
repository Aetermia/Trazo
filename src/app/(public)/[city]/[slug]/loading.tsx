import { Skeleton } from "@/shared/ui";

/** Detail loading state shaped like the real page: header, map, trace, stops. */
export default function LoadingDetail() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-4 py-6">
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-40 w-full" />
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </main>
  );
}
