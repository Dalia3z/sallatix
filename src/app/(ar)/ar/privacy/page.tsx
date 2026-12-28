import type { Metadata } from "next";
import { Link } from "@/components/locale-link";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description:
    "البيانات التي نجمعها، ولماذا، وكم من الوقت نحتفظ بها، وكيف تمارس حقوقك في الوصول والحذف.",
  alternates: {
    canonical: "/ar/privacy",
    languages: { "fr-MA": "/privacy", "ar-MA": "/ar/privacy", "x-default": "/privacy" },
  },
};

/**
 * The privacy policy in Arabic. Same commitments as the French page, which stays
 * the reference text.
 */
export default function ArabicPrivacyPage() {
  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">
        سياسة الخصوصية
      </h1>
      <p className="mt-2 text-sm text-sand-700">
        ما نجمعه من بيانات عند الطلب، ولماذا، وحقوقك. النسخة الفرنسية هي النص المرجعي.
      </p>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">1. البيانات التي نجمعها</h2>
        <p className="mt-2 text-sm text-sand-700">
          عند الطلب: الاسم، الهاتف، البريد الإلكتروني وعنوان التوصيل. هذه البيانات
          ضرورية لتسليم الطلب. لا نطلب أي بيانات بنكية: الدفع يتم نقداً عند التسليم.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">2. لماذا نستعملها</h2>
        <p className="mt-2 text-sm text-sand-700">
          لتأكيد الطلب، وإرساله، وتتبّعه، والرد على أسئلتك. لا نستعمل بياناتك لإرسال
          رسائل إعلانية بدون موافقتك.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">3. من يراها</h2>
        <p className="mt-2 text-sm text-sand-700">
          فريق المتجر، وشركة التوصيل التي تحمل الطلب (الاسم والهاتف والعنوان فقط).
          لا نبيع بياناتك ولا نشاركها مع أطراف أخرى.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">4. مدة الاحتفاظ</h2>
        <p className="mt-2 text-sm text-sand-700">
          نحتفظ ببيانات الطلب للمدة اللازمة للمحاسبة وخدمة ما بعد البيع، ثم نحذفها.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">5. حقوقك</h2>
        <p className="mt-2 text-sm text-sand-700">
          يمكنك طلب الوصول إلى بياناتك أو تصحيحها أو حذفها.{" "}
          <Link
            href="/contact"
            className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
          >
            اتصل بنا
          </Link>{" "}
          مع رقم الطلب إن وُجد.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">6. ملفات تعريف الارتباط</h2>
        <p className="mt-2 text-sm text-sand-700">
          نستعمل ملفات تعريف ارتباط ضرورية فقط: سلة المشتري، جلسة الدخول، واللغة
          المختارة. لا نستعمل ملفات تتبّع إعلاني.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">7. الأمان</h2>
        <p className="mt-2 text-sm text-sand-700">
          الموقع يعمل عبر HTTPS، وكلمات السر مخزّنة مشفّرة. الوصول إلى بيانات الطلبات
          محصور بمن يحتاجها للعمل عليها.
        </p>
      </section>
    </main>
  );
}
