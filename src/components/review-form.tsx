"use client";

import { useActionState, useState } from "react";
import { createReviewAction } from "@/lib/commerce/reviews-actions";
import { useT } from "@/components/locale-provider";
import { SubmitButton } from "@/components/submit-button";

export function ReviewForm({ productId, slug }: { productId: string; slug: string }) {
  const t = useT();
  const [state, formAction] = useActionState(createReviewAction, {});
  const [rating, setRating] = useState(5);

  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-brand-100 bg-surface p-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rating" value={rating} />

      <div>
        <span className="block text-sm font-medium text-brand-900">{t.product.yourRating}</span>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={t.product.starsAria(n)}
              className={`text-2xl transition-transform hover:scale-110 ${
                n <= rating ? "text-yellow-400" : "text-brand-200"
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div>
        <input
          name="title"
          type="text"
          placeholder={t.product.reviewTitle}
          className="w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500"
        />
      </div>
      <div>
        <textarea
          name="body"
          rows={3}
          required
          placeholder={t.product.reviewBody}
          className="w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500"
        />
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="text-sm font-medium text-green-600">{t.product.reviewThanks}</p>
      ) : null}

      <SubmitButton
        pendingLabel={t.product.submitting}
        className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {t.product.submitReview}
      </SubmitButton>
    </form>
  );
}
