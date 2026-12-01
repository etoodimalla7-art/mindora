import React from "react";

const ShimmerBlock: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`mindora-shimmer rounded-xl ${className}`} aria-hidden="true" />
);

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
    <ShimmerBlock className="h-44 w-full rounded-3xl" />
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2D3748] dark:bg-[#131824]"
        >
          <ShimmerBlock className="h-3.5 w-20" />
          <ShimmerBlock className="mt-4 h-7 w-16" />
        </div>
      ))}
    </div>
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <ShimmerBlock className="h-5 w-44" />
        <ShimmerBlock className="h-24 w-full rounded-2xl" />
        <ShimmerBlock className="h-24 w-full rounded-2xl" />
      </div>
      <div className="space-y-3">
        <ShimmerBlock className="h-5 w-36" />
        <ShimmerBlock className="h-52 w-full rounded-2xl" />
      </div>
    </div>
  </div>
);

export const ChatSkeleton: React.FC = () => (
  <div className="space-y-4 p-4" aria-busy="true" aria-label="Loading conversation">
    <div className="flex justify-start">
      <ShimmerBlock className="h-16 w-2/3 rounded-2xl" />
    </div>
    <div className="flex justify-end">
      <ShimmerBlock className="h-12 w-1/2 rounded-2xl" />
    </div>
    <div className="flex justify-start">
      <ShimmerBlock className="h-24 w-3/4 rounded-2xl" />
    </div>
  </div>
);

export const PlannerSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading study plans">
    <ShimmerBlock className="h-12 w-56" />
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#2D3748] dark:bg-[#131824]"
        >
          <ShimmerBlock className="h-3.5 w-32" />
          <ShimmerBlock className="h-5 w-48" />
          <ShimmerBlock className="h-2 w-full rounded-full" />
          <ShimmerBlock className="h-3 w-40" />
        </div>
      ))}
    </div>
  </div>
);

export const LearnSkeleton: React.FC = () => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading resources">
    {Array.from({ length: 6 }).map((_, i) => (
      <div
        key={i}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#2D3748] dark:bg-[#131824]"
      >
        <div className="flex items-center justify-between">
          <ShimmerBlock className="h-11 w-11 rounded-2xl" />
          <ShimmerBlock className="h-3.5 w-16" />
        </div>
        <ShimmerBlock className="h-5 w-36" />
        <ShimmerBlock className="h-10 w-full" />
      </div>
    ))}
  </div>
);

export const ProfileSkeleton: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-6" aria-busy="true" aria-label="Loading profile">
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#2D3748] dark:bg-[#131824]">
      <ShimmerBlock className="h-44 w-full rounded-none" />
      <div className="space-y-4 p-6">
        <ShimmerBlock className="-mt-12 h-20 w-20 rounded-2xl border-4 border-white dark:border-[#131824]" />
        <ShimmerBlock className="h-6 w-48" />
        <ShimmerBlock className="h-4 w-72" />
        <div className="grid grid-cols-3 gap-3 pt-2">
          <ShimmerBlock className="h-14 w-full" />
          <ShimmerBlock className="h-14 w-full" />
          <ShimmerBlock className="h-14 w-full" />
        </div>
      </div>
    </div>
    <ShimmerBlock className="h-44 w-full rounded-2xl" />
  </div>
);

export const GroupsSkeleton: React.FC = () => (
  <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Loading study groups">
    {Array.from({ length: 4 }).map((_, i) => (
      <div
        key={i}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#2D3748] dark:bg-[#131824]"
      >
        <div className="flex items-center gap-3">
          <ShimmerBlock className="h-11 w-11 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <ShimmerBlock className="h-4 w-40" />
            <ShimmerBlock className="h-3 w-28" />
          </div>
        </div>
        <ShimmerBlock className="h-9 w-full" />
        <ShimmerBlock className="h-9 w-full" />
      </div>
    ))}
  </div>
);

export const DmSkeleton: React.FC = () => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading messages">
    {Array.from({ length: 4 }).map((_, i) => (
      <div
        key={i}
        className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2D3748] dark:bg-[#131824]"
      >
        <div className="flex flex-1 items-center gap-3.5">
          <ShimmerBlock className="h-11 w-11 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <ShimmerBlock className="h-4 w-36" />
            <ShimmerBlock className="h-3 w-52" />
          </div>
        </div>
        <ShimmerBlock className="h-4 w-12" />
      </div>
    ))}
  </div>
);

export const NotificationsSkeleton: React.FC = () => (
  <div className="space-y-3" aria-busy="true" aria-label="Loading notifications">
    {Array.from({ length: 4 }).map((_, i) => (
      <div
        key={i}
        className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#2D3748] dark:bg-[#131824]"
      >
        <ShimmerBlock className="h-8 w-8 rounded-xl" />
        <div className="flex-1 space-y-2">
          <ShimmerBlock className="h-4 w-44" />
          <ShimmerBlock className="h-3 w-full" />
        </div>
      </div>
    ))}
  </div>
);

export const CardListSkeleton: React.FC<{ cards?: number }> = ({ cards = 3 }) => (
  <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading content">
    {Array.from({ length: cards }).map((_, i) => (
      <div
        key={i}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#2D3748] dark:bg-[#131824]"
      >
        <ShimmerBlock className="h-4 w-28" />
        <ShimmerBlock className="h-5 w-48" />
        <ShimmerBlock className="h-10 w-full" />
      </div>
    ))}
  </div>
);
