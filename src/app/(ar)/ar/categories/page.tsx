import type { Metadata } from "next";
import CategoriesPage from "@/app/(fr)/categories/page";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "كل الأقسام",
  description:
    "كل أقسام Sallatix: منزل، صحة، هواتف، رياضة وأطفال، بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
  alternates: {
    canonical: "/ar/categories",
    languages: {
      "fr-MA": "/categories",
      "ar-MA": "/ar/categories",
      "x-default": "/categories",
    },
  },
};

export default function ArabicCategories() {
  return <CategoriesPage locale="ar" />;
}
