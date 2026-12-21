interface SkeletonProps {
  className?: string;
}

/** Loading placeholder block; pair with layout classes to match real content. */
export function Skeleton({ className = "" }: SkeletonProps) {
  return <div aria-hidden="true" className={`animate-pulse rounded-sm bg-paper-sunken ${className}`} />;
}
