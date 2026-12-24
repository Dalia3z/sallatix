import { ProductGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-6 space-y-2">
        <ProductGridSkeleton count={12} />
      </div>
    </main>
  );
}
