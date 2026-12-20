/** Shared skeleton primitives for route `loading.tsx` states. */

import { BrandLoader } from "@/components/brand-loader";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-brand-100/80 ${className}`} />;
}

function SkeletonLoader() {
  return (
    <div className="flex justify-center py-8">
      <BrandLoader className="h-10 w-10 text-brand-500" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div>
      <SkeletonLoader />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-brand-100 bg-surface"
          >
            <Skeleton className="aspect-square rounded-none" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <main>
      <div className="border-b border-brand-100 bg-brand-950">
        <div className="relative aspect-[4/5] md:aspect-[12/5]">
          <Skeleton className="absolute inset-0 rounded-none bg-brand-800/60" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>
      </div>
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <Skeleton className="mb-4 h-7 w-48" />
        <ProductGridSkeleton count={8} />
      </section>
    </main>
  );
}

export function ProductDetailSkeleton() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <SkeletonLoader />
      <Skeleton className="h-4 w-40" />
      <div className="mt-6 rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
        <Skeleton className="aspect-square w-full rounded-lg" />
        <div className="mt-6 space-y-3">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    </main>
  );
}

export function PageSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <SkeletonLoader />
      <Skeleton className="mb-6 h-8 w-56" />
      <div className="space-y-3 rounded-2xl border border-brand-100 bg-surface p-6 shadow-sm">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
        <Skeleton className="h-12 w-full" />
      </div>
    </main>
  );
}

