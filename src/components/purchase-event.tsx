"use client";

import { useEffect } from "react";
import { claimPurchaseEvent } from "@/lib/commerce/purchase-event";

/**
 * Reports the order to Google Analytics, once.
 *
 * The purchase event is the whole point of the tag on this page: without it
 * Analytics counts visits and never orders, so no campaign can be credited with
 * a sale. It is sent from the browser because that is where the tag and the
 * buyer's Analytics session live - the visit that produced the order is the one
 * the report has to credit.
 *
 * Three things keep it from firing twice:
 *  - the order row's `purchaseEventSentAt`, claimed on the server before the
 *    send, which is the only guard that holds across tabs, devices and the
 *    e-mailed order link;
 *  - a localStorage mark, so a reload does not even ask the server again;
 *  - the transaction id, which Analytics itself uses to deduplicate purchases.
 *
 * With no tag on the page (blocked, or the measurement id unset) nothing is
 * claimed: the order stays open for a later visit where the tag does load.
 */
const STORAGE_PREFIX = "sallatix_ga_purchase:";

function alreadySent(reference: string): boolean {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + reference) === "1";
  } catch {
    return false;
  }
}

function rememberSent(reference: string): void {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + reference, "1");
  } catch {
    // Private mode or a full quota: the server-side claim still holds.
  }
}

export function PurchaseEvent({ references }: { references: string[] }) {
  // One dependency for the whole list: the effect runs when the set of orders on
  // the page changes, not on every render.
  const key = references.join(",");

  useEffect(() => {
    const gtag = window.gtag;
    if (typeof gtag !== "function") return;

    let stopped = false;
    void (async () => {
      for (const reference of key.split(",")) {
        if (stopped || !reference) continue;
        if (alreadySent(reference)) continue;
        const payload = await claimPurchaseEvent(reference);
        if (!payload) {
          // Another tab, another device or an earlier visit already reported it.
          rememberSent(reference);
          continue;
        }
        gtag("event", "purchase", {
          transaction_id: payload.transaction_id,
          value: payload.value,
          currency: payload.currency,
          items: payload.items,
        });
        rememberSent(reference);
      }
    })();

    return () => {
      stopped = true;
    };
  }, [key]);

  return null;
}
