import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="dashboard-layout">
      <div className="dashboard-left space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="dashboard-stats-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[146px] rounded-2xl" />
          ))}
        </div>
        <div className="dashboard-charts-grid">
          <Skeleton className="h-[240px] rounded-2xl" />
          <Skeleton className="h-[240px] rounded-2xl" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[74px] rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="dashboard-right space-y-6">
        <Skeleton className="h-[180px] rounded-2xl" />
        <Skeleton className="h-[240px] rounded-2xl" />
        <Skeleton className="h-[200px] rounded-2xl" />
      </div>
    </div>
  );
}
