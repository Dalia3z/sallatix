import type { Metadata } from "next";
import ContactPage from "@/app/(fr)/contact/page";

export const metadata: Metadata = {
  title: "اتصل بنا",
  description: "سؤال عن طلب أو منتج؟ اكتب لنا أو اتصل بنا.",
  alternates: {
    canonical: "/ar/contact",
    languages: { "fr-MA": "/contact", "ar-MA": "/ar/contact", "x-default": "/contact" },
  },
};

export default function ArabicContact() {
  return <ContactPage locale="ar" />;
}
