import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { getSellerIdentity } from "@/components/seller-identity";

export const metadata: Metadata = {
  title: "شروط البيع العامة",
  description: "شروط البيع العامة لمتجر Sallatix: الطلب، الأسعار، الدفع عند التسليم، التوصيل والإرجاع.",
  alternates: {
    canonical: "/ar/terms",
    languages: { "fr-MA": "/terms", "ar-MA": "/ar/terms", "x-default": "/terms" },
  },
};

/**
 * The CGV in Arabic.
 *
 * Same sections and same commitments as the French page, which stays the
 * reference text: this is a translation of it, not a second set of terms.
 */
export default function ArabicTermsPage() {
  const seller = getSellerIdentity();

  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">
        شروط البيع العامة
      </h1>
      <p className="mt-2 text-sm text-sand-700">
        تنطبق هذه الشروط على كل طلب يُقدَّم على متجر Sallatix. النسخة الفرنسية هي
        النص المرجعي.
      </p>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">1. الموضوع</h2>
        <p className="mt-2 text-sm text-sand-700">
          تحدد هذه الشروط شروط بيع المنتجات المعروضة على متجر Sallatix، وهي متجر
          إلكتروني مغربي يبيع بالدفع عند التسليم. كل طلب يعني قبولاً كاملاً لهذه
          الشروط.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">2. البائع</h2>
        <p className="mt-2 text-sm text-sand-700">
          {seller.legalName ?? "Sallatix"}
          {seller.address ? ` — ${seller.address}` : ""}
          {seller.phone ? ` — الهاتف: ${seller.phone}` : ""}
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">3. الأسعار</h2>
        <p className="mt-2 text-sm text-sand-700">
          الأسعار معروضة بالدرهم المغربي، وتشمل التوصيل كما هو مبين في ملخّص الطلب.
          يمكن أن تتغير الأسعار في أي وقت، لكن السعر المطبق هو المعروض عند تأكيد الطلب.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">4. الطلب والدفع</h2>
        <p className="mt-2 text-sm text-sand-700">
          يُقدَّم الطلب بدون أي دفع مسبق وبدون بطاقة بنكية. يُؤكَّد الطلب هاتفياً عند
          الحاجة، ثم يُسلَّم؛ ويُدفع المبلغ كاملاً نقداً لعامل التوصيل عند الاستلام.
          يمكنك الطلب بدون حساب.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">5. التوصيل</h2>
        <p className="mt-2 text-sm text-sand-700">
          نوصّل إلى جميع مدن المغرب خلال 2 إلى 4 أيام عمل بعد تأكيد الطلب. التفاصيل
          في{" "}
          <Link
            href="/delivery"
            className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
          >
            صفحة التوصيل
          </Link>
          .
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">6. الإرجاع</h2>
        <p className="mt-2 text-sm text-sand-700">
          يمكنك إرجاع منتج خلال 7 أيام من الاستلام، وفق الشروط المنشورة في{" "}
          <Link
            href="/returns"
            className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
          >
            صفحة الإرجاع
          </Link>
          .
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">7. المسؤولية</h2>
        <p className="mt-2 text-sm text-sand-700">
          المنتجات المعروضة مطابقة لوصفها. لا يتحمل المتجر مسؤولية استعمال المنتج
          بشكل مخالف لتعليمات الصانع. إذا وصل المنتج معيباً أو لا يطابق الطلب،
          فالتزامنا هو الاستبدال أو الاسترداد.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">8. القانون المطبق</h2>
        <p className="mt-2 text-sm text-sand-700">
          تخضع هذه الشروط للقانون المغربي، وخصوصاً القانون 31.08 المتعلق بحماية
          المستهلك. أي خلاف يُحلّ ودياً أولاً، وإلا أمام المحاكم المختصة.
        </p>
      </section>
    </main>
  );
}
