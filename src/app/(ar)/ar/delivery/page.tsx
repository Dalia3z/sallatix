import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { deliveryCopy } from "@/lib/commerce/delivery";

export const metadata: Metadata = {
  title: "التوصيل",
  description:
    "مناطق التوصيل ومدده داخل المغرب، والدفع عند التسليم، وكيف تتبّع طلبك بعد تأكيده.",
  alternates: {
    canonical: "/ar/delivery",
    languages: { "fr-MA": "/delivery", "ar-MA": "/ar/delivery", "x-default": "/delivery" },
  },
};

/**
 * Arabic delivery terms.
 *
 * The two paragraphs that carry money come from deliveryCopy("ar"), the same
 * rule the checkout charges from, so the page cannot promise free delivery while
 * the checkout adds a fee.
 */
export default function ArabicDeliveryPage() {
  const delivery = deliveryCopy("ar");

  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">التوصيل</h1>
      <p className="mt-2 text-sm text-sand-700">
        كيف يصل طلبك، وما تدفعه لعامل التوصيل.
      </p>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">المناطق المغطاة</h2>
        <p className="mt-2 text-sm text-sand-700">
          نوصّل إلى جميع مدن المغرب. إذا تعذّر الوصول إلى عنوان ما، نتصل بك قبل
          الإرسال ويُلغى الطلب بدون أي مصاريف.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">المدد</h2>
        <p className="mt-2 text-sm text-sand-700">
          يُحضَّر الطلب ثم يُسلَّم إلى الناقل. يتم التوصيل خلال 2 إلى 4 أيام عمل بعد
          تأكيد الطلب. قد تطول المدة في أيام العطل وفي فترات الضغط؛ ونخبرك مسبقاً
          إذا كان هناك تأخير متوقع.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">مصاريف التوصيل</h2>
        <p className="mt-2 text-sm text-sand-700">{delivery.feeParagraph}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">الدفع عند التسليم</h2>
        <p className="mt-2 text-sm text-sand-700">{delivery.paymentParagraph}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">استلام الطلب</h2>
        <p className="mt-2 text-sm text-sand-700">
          تفقّد الطلب بحضور عامل التوصيل. إذا كان التغليف متضرراً، ارفض الطلب أو
          أبلِغ فوراً: فهذا هو الدليل الذي يسمح بالتعويض. قد يتصل بك عامل التوصيل
          قبل الحضور؛ أبقِ هاتفك متاحاً يوم التوصيل.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">تتبّع طلبك</h2>
        <p className="mt-2 text-sm text-sand-700">
          يصلك رابط تتبّع بالبريد الإلكتروني بعد تأكيد الطلب. ويمكنك أيضاً{" "}
          <Link
            href="/order"
            className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
          >
            تتبّع طلبك برقمه
          </Link>
          .
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">الإرجاع</h2>
        <p className="mt-2 text-sm text-sand-700">
          يمكنك إرجاع منتج خلال 7 أيام. التفاصيل في{" "}
          <Link
            href="/returns"
            className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
          >
            صفحة الإرجاع
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
