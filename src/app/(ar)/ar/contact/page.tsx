import type { Metadata } from "next";
import ContactPage from "@/app/(fr)/contact/page";

export const metadata: Metadata = {
  title: "اتصل بنا",
  description:
    "سؤال عن طلب أو منتج أو توصيل؟ اكتب لنا أو اتصل بنا من الاثنين إلى الجمعة، من 9 صباحاً إلى 6 مساءً.",
  alternates: {
    canonical: "/ar/contact",
    languages: { "fr-MA": "/contact", "ar-MA": "/ar/contact", "x-default": "/contact" },
  },
};

export default function ArabicContact() {
  return <ContactPage locale="ar" />;
}
