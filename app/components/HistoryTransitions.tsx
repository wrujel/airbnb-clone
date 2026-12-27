"use client";

import { startTransition, useEffect, useLayoutEffect, useState } from "react";

/**
 * Makes the browser's Back and Forward animate the way links do.
 *
 * React skips view transitions for updates made during a `popstate` event, which
 * is when Next.js handles these buttons, since the browser scrolls right after
 * it. The Navigation API lets us do the scrolling ourselves, so the router can be
 * told about the new entry outside of that event. Browsers without it, and swipes
 * the browser has already animated, keep changing pages at once.
 *
 * Has to be mounted together with the root layout: listeners on `window` run in
 * the order they were added, and this one must come before the router's.
 */
const HistoryTransitions = () => {
  const [arrival, setArrival] = useState<{ scrollY: number }>();

  // The new page is in place but not on screen yet, so what it animates from and
  // to is measured at the position it will be shown at.
  useLayoutEffect(() => {
    if (arrival) {
      window.scrollTo(0, arrival.scrollY);
    }
  }, [arrival]);

  useEffect(() => {
    if (!window.navigation || !("startViewTransition" in document)) {
      return;
    }

    // Where each history entry was left. The browser keeps this too, but loses it
    // once the entry is written to, which both we and the router do on arrival.
    const positions = new Map<string, number>();
    let isHandled = false;

    const handleNavigate = (event: NavigateEvent) => {
      const { scrollY } = window;

      if (event.navigationType !== "replace") {
        positions.set(window.navigation.currentEntry!.key, scrollY);
      }

      if (event.navigationType !== "traverse") {
        return;
      }

      isHandled =
        event.canIntercept && !event.hashChange && !event.hasUAVisualTransition;

      if (!isHandled) {
        return;
      }

      event.intercept({
        scroll: "manual",
        focusReset: "manual",
        handler: async () => {
          // Firefox scrolls in spite of `manual`, with the old page still showing.
          // Let it, then put that page back to where it animates from.
          await new Promise((resolve) => setTimeout(resolve));
          window.scrollTo(0, scrollY);

          startTransition(() => {
            // The address is already the new one. Writing it again is how the
            // router is asked to render the entry the browser is now at.
            window.history.replaceState(null, "", window.location.href);
            setArrival({ scrollY: positions.get(event.destination.key) ?? 0 });
          });
        },
      });
    };

    const handlePopState = (event: PopStateEvent) => {
      if (isHandled) {
        event.stopImmediatePropagation();
      }
    };

    window.navigation.addEventListener("navigate", handleNavigate);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.navigation.removeEventListener("navigate", handleNavigate);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return null;
};

export default HistoryTransitions;
