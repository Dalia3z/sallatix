import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guardAdminPage } from "@/lib/auth/page-guard";
import { hasPermission, type AdminRole } from "@/lib/auth/permissions";
import { getProductCoverView } from "@/lib/admin/cover-service";
import {
  Card,
  EmptyState,
  PageHeader,
  UnauthorizedState,
} from "../../../_components/ui";

const COVER_MESSAGES: Record<string, { text: string; tone: "ok" | "error" }> = {
  ok: { text: "Cover updated.", tone: "ok" },
  same: { text: "That image was already the cover — nothing changed.", tone: "ok" },
  error: { text: "The cover could not be changed.", tone: "error" },
};

/**
 * Cover control for one product.
 *
 * Lists every gallery image and lets an admin set any of them as the cover. The
 * write goes through POST /admin/catalog/[productId]/images/set, which moves the
 * `isPrimary` flag inside a transaction. Nothing else about the images changes,
 * so setting a previous cover back is the same operation in reverse.
 */
export default async function AdminProductCoverPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ cover?: string; message?: string; key?: string }>;
}) {
  const guard = await guardAdminPage("admin.catalog.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const { productId } = await params;
  const { cover, message, key } = await searchParams;
  const product = await getProductCoverView(productId);
  if (!product) notFound();

  const canManage = hasPermission(guard.role as AdminRole, "admin.catalog.moderate");
  const coverImage = product.images.find((image) => image.isPrimary) ?? null;
  const banner = cover ? COVER_MESSAGES[cover] : undefined;

  return (
    <div>
      <PageHeader
        title={`Cover image — ${product.name}`}
        description="Pick which gallery image is the product's cover. The chosen image is flagged primary; the other rows keep their order, keys and alt text."
      />

      <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <Link
          href="/admin/catalog"
          className="text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
        >
          ← Back to catalog
        </Link>
        <Link
          href={`/products/${product.slug}`}
          target="_blank"
          rel="noreferrer"
          className="text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
        >
          View storefront page ↗
        </Link>
        <span className="font-mono text-xs text-brand-900/60">{product.slug}</span>
      </div>

      {banner ? (
        <p
          className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
            banner.tone === "ok"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {banner.text}
          {cover === "ok" && key ? (
            <span className="mt-1 block font-mono text-xs break-all text-brand-900/70">
              now showing {key}
            </span>
          ) : null}
          {message ? <span className="mt-1 block text-xs">{message}</span> : null}
        </p>
      ) : null}

      <Card
        title="Gallery images"
        description={
          coverImage
            ? `Cover right now: ${coverImage.objectKey}`
            : "This product has no image flagged as the cover."
        }
      >
        {product.images.length === 0 ? (
          <EmptyState message="This product has no images yet." />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {product.images.map((image) => (
              <li
                key={image.id}
                className={`rounded-xl border p-3 ${
                  image.isPrimary ? "border-brand-600 bg-brand-50/40" : "border-brand-100"
                }`}
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-brand-50">
                  <Image
                    src={image.objectKey}
                    alt={image.altText ?? product.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 320px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-2 font-mono text-[11px] leading-4 break-all text-brand-900/70">
                  {image.objectKey}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-brand-900/60">position {image.position}</span>
                  {image.isPrimary ? (
                    <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-medium text-white">
                      Current cover
                    </span>
                  ) : canManage ? (
                    <form
                      method="post"
                      action={`/admin/catalog/${product.id}/images/set`}
                    >
                      <input type="hidden" name="imageId" value={image.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-brand-200 px-3 py-1.5 text-xs font-medium text-brand-900 hover:bg-brand-50"
                      >
                        Set as cover
                      </button>
                    </form>
                  ) : (
                    <span className="text-xs text-brand-900/50">—</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {!canManage ? (
        <p className="mt-4 text-xs text-brand-900/60">
          Setting a cover requires the admin.catalog.moderate permission.
        </p>
      ) : null}
    </div>
  );
}
