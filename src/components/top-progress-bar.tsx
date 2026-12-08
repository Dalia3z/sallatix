"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Thin top progress bar shown during client-side navigations (route changes,
 * query-string changes). Skips the very first render so it only animates on
 * actual navigation, not the initial page load.
 */
export function TopProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const firstRender = useRef(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    setVisible(true);
    setWidth(15);
    const t1 = setTimeout(() => setWidth(60), 120);
    const t2 = setTimeout(() => setWidth(90), 650);
    const t3 = setTimeout(() => {
      setWidth(100);
      const t4 = setTimeout(() => {
        setVisible(false);
        setWidth(0);
      }, 220);
      timers.current.push(t4);
    }, 1000);
    timers.current.push(t1, t2, t3);

    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [pathname, searchParams]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5">
      <div
        className="h-full bg-brand-600 transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${width}%`, opacity: visible ? 1 : 0 }}
      />
    </div>
  );
}
