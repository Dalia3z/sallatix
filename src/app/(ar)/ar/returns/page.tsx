import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { deliveryCopy } from "@/lib/commerce/delivery";

export const metadata: Metadata = {
  title: "الإرجاع والاسترداد",
  description: "شروط إرجاع المنتج خلال 7 أيام، وكيف يُسترد المبلغ المدفوع.",
  alternates: {
    canonical: "/ar/returns",
    languages: { "fr-MA": "/returns", "ar-MA": "/ar/returns", "x-default": "/returns" },
  },
};

export default function ArabicReturnsPage() {
  const delivery = deliveryCopy("ar");

  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">
        الإرجاع والاسترداد
      </h1>
      <p className="mt-2 text-sm text-sand-700">
        ماذا تفعل إذا لم يعجبك المنتج أو وصل ناقصاً أو معيباً.
      </p>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">المدة</h2>
        <p className="mt-2 text-sm text-sand-700">
          لديك 7 أيام من يوم استلام الطلب لطلب الإرجاع.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">شروط الإرجاع</h2>
        <p className="mt-2 text-sm text-sand-700">
          يجب أن يكون المنتج كاملاً وغير مستعمل، في تغليفه الأصلي مع كل ما رافقه.
          المنتجات التي لا يمكن إرجاعها لأسباب صحية (منتجات العناية الشخصية المفتوحة)
          لا تُقبل إلا إذا كانت معيبة أو لا تطابق الطلب.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">كيف تطلب الإرجاع</h2>
        <p className="mt-2 text-sm text-sand-700">
          اتصل بنا أو اكتب لنا مع رقم الطلب (يبدأ بـ ORD-) وسبب الإرجاع. نرشدك إلى
          طريقة إعادة المنتج، ونؤكد لك قبول الطلب قبل إرسال أي شيء.
        </p>
        <p className="mt-2 text-sm text-sand-700">
          <Link
            href="/contact"
            className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
          >
            اتصل بنا
          </Link>
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">الاسترداد</h2>
        <p className="mt-2 text-sm text-sand-700">{delivery.returnParagraph}</p>
        <p className="mt-2 text-sm text-sand-700">
          يُسترد المبلغ بعد فحص المنتج المُرجَع، بنفس الطريقة التي دفعت بها (نقداً
          عند التسليم أو تحويلاً).
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lead font-semibold tracking-tight text-ink">منتج معيب أو ناقص</h2>
        <p className="mt-2 text-sm text-sand-700">
          إذا وصل المنتج معيباً أو ناقصاً، أبلِغنا خلال 48 ساعة من الاستلام مع صورة
          للتغليف والمنتج. نتكفل في هذه الحالة بإعادة الإرسال أو الاسترداد الكامل.
        </p>
      </section>
    </main>
  );
}
