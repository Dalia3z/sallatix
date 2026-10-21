import { guardAdminPage } from "@/lib/auth/page-guard";
import {
  Card,
  PageHeader,
  UnauthorizedState,
  UnavailableState,
} from "../_components/ui";

export default async function AdminSeoPage() {
  const guard = await guardAdminPage("admin.seo.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="SEO & Analytics"
        description="Technical SEO diagnostics and connected analytics. Diagnostics require connected data sources and are never fabricated."
      />
      <div className="space-y-6">
        <Card title="Search Console & analytics">
          <UnavailableState label="Search Console and analytics are not connected. Connect the data source to see indexing, sitemap, and search-performance diagnostics." />
        </Card>
        <Card title="On-page SEO foundation">
          <ul className="list-inside list-disc space-y-1 text-sm text-brand-900/80">
            <li>Stable slugs on products and categories (schema level).</li>
            <li>Per-product <code>metaTitle</code> and <code>metaDescription</code> fields (schema level).</li>
            <li>Sitemap generation, structured data, and canonical strategy are pending implementation.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
