import { Skeleton } from "@/shared/ui";

/** Explore loading state shaped like the real card list. */
export default function LoadingExplore() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-6">
      <header>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="mt-2 h-8 w-64" />
      </header>
      <ul className="flex flex-col gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i}>
            <Skeleton className="h-24 w-full" />
          </li>
        ))}
      </ul>
    </main>
  );
}
