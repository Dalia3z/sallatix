"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";
import { useT } from "@/components/locale-provider";

/**
 * A submit button that answers the tap itself.
 *
 * `useFormStatus` reports the state of the form the button sits in, so the
 * store's own "S" mark appears the instant it is pressed and stays until the
 * server has answered. That round trip is the thing a buyer on a weak
 * connection was staring at in silence: the button looked dead, so the site
 * looked broken.
 *
 * Three details that matter on a phone:
 *  - the button is disabled while the action runs, so a second tap cannot send
 *    the same order or the same cart change twice;
 *  - after six seconds it says the connection is slow rather than spinning
 *    forever with no explanation;
 *  - the spinner is `Spinner`, the same S the page-level loader draws, never a
 *    second loading language for the same shop.
 */
export function SubmitButton({
  children,
  pendingLabel,
  className = "",
  disabled = false,
  spinnerClassName = "h-4 w-4",
  slowAfterMs = 6000,
}: {
  children: React.ReactNode;
  /** Words shown while the action runs; the label it replaces by default. */
  pendingLabel?: React.ReactNode;
  className?: string;
  disabled?: boolean;
  spinnerClassName?: string;
  slowAfterMs?: number;
}) {
  const t = useT();
  const { pending } = useFormStatus();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) {
      setSlow(false);
      return;
    }
    const id = setTimeout(() => setSlow(true), slowAfterMs);
    return () => clearTimeout(id);
  }, [pending, slowAfterMs]);

  return (
    <>
      <button
        type="submit"
        disabled={disabled || pending}
        aria-busy={pending || undefined}
        className={`${className}${pending ? " cursor-progress" : ""}`}
      >
        {pending ? (
          <>
            <Spinner className={`${spinnerClassName} shrink-0`} />
            <span>{pendingLabel ?? children}</span>
          </>
        ) : (
          children
        )}
      </button>
      {pending && slow ? (
        <span role="status" className="mt-1 block text-meta text-sand-600">
          {t.common.slowConnection}
        </span>
      ) : null}
    </>
  );
}
