import { Skeleton } from "@/components/ui/skeleton";

export default function TestsLoading() {
  return (
    <div className="lumina-page-wrapper">
      <div className="mx-auto max-w-[1060px] space-y-8">
        <Skeleton className="h-[239px] w-full rounded-3xl" />
        <div className="pte-test-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[340px] rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
