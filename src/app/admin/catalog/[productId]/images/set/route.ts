import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/authorize";
import { hasPermission, isAdminRole } from "@/lib/auth/permissions";
import { setProductCover } from "@/lib/admin/cover-service";

/**
 * Set a product's cover image (the admin cover control's write path).
 *
 * POST only, admin-authenticated with the same server-side check the /admin
 * pages use, and same-origin only: this is a plain form post from the cover
 * page, not an API for other callers. The image has to belong to the product in
 * the URL; both ids come from the page that rendered them and are re-checked
 * here.
 */
export const dynamic = "force-dynamic";

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(
  request: Request,
  ctx: { params: Promise<{ productId: string }> },
) {
  const { productId } = await ctx.params;
  const back = new URL(`/admin/catalog/${productId}/images`, request.url);

  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }

  const session = await getAuthContext();
  if (!session) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `/admin/catalog/${productId}/images`);
    return NextResponse.redirect(login, 303);
  }
  if (!isAdminRole(session.role) || !hasPermission(session.role, "admin.catalog.moderate")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const form = await request.formData();
  const imageId = String(form.get("imageId") ?? "").trim();
  if (!imageId) {
    back.searchParams.set("cover", "error");
    back.searchParams.set("message", "No image was chosen.");
    return NextResponse.redirect(back, 303);
  }

  const result = await setProductCover({
    productId,
    imageId,
    actorId: session.userId,
  });

  if (!result.ok) {
    back.searchParams.set("cover", "error");
    back.searchParams.set("message", result.error);
    return NextResponse.redirect(back, 303);
  }

  back.searchParams.set("cover", result.changed ? "ok" : "same");
  back.searchParams.set("key", result.newKey);
  return NextResponse.redirect(back, 303);
}
