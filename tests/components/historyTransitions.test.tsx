import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import HistoryTransitions from "@/app/components/HistoryTransitions";

interface Intercepted {
  scroll: string;
  handler: () => Promise<void>;
}

/** What the browser reports when the visitor leaves `from` for `to`. */
const navigate = (
  from: string,
  to: string,
  details: Partial<NavigateEvent> = {},
) => {
  const intercept = vi.fn<(options: Intercepted) => void>();

  Object.assign(window.navigation, { currentEntry: { key: from } });
  window.navigation.dispatchEvent(
    Object.assign(new Event("navigate"), {
      navigationType: "traverse",
      canIntercept: true,
      hashChange: false,
      hasUAVisualTransition: false,
      destination: { key: to },
      intercept,
      ...details,
    }),
  );

  return intercept;
};

const pressBack = (details: Partial<NavigateEvent> = {}) => {
  const intercept = navigate("details", "home", details);
  window.dispatchEvent(new PopStateEvent("popstate"));

  return intercept;
};

const scrollPage = (scrollY: number) =>
  Object.assign(window, { scrollY });

describe("HistoryTransitions", () => {
  const router = vi.fn();
  const scrollTo = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("scrollTo", scrollTo);
    vi.stubGlobal("navigation", new EventTarget());
    Object.assign(document, { startViewTransition: vi.fn() });
  });

  afterEach(() => {
    Reflect.deleteProperty(document, "startViewTransition");
    window.removeEventListener("popstate", router);
    scrollPage(0);
  });

  const mount = () => {
    const view = render(<HistoryTransitions />);
    // The router starts listening after everything inside of it has.
    window.addEventListener("popstate", router);

    return view;
  };

  it("takes Back over from the router's own handling", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    mount();

    const intercept = pressBack();

    expect(router).not.toHaveBeenCalled();
    expect(intercept).toHaveBeenCalledTimes(1);

    await act(() => intercept.mock.calls[0][0].handler());

    // Without Next.js' own marker in the state, or the router ignores it.
    expect(replaceState).toHaveBeenCalledWith(null, "", window.location.href);
  });

  it("returns to where the page was left", async () => {
    mount();

    scrollPage(2672);
    navigate("home", "details", { navigationType: "push" });
    // The router writing to the entry it has just arrived at.
    scrollPage(0);
    navigate("home", "home", { navigationType: "replace" });
    scrollPage(500);
    const intercept = pressBack();

    expect(intercept.mock.calls[0][0].scroll).toBe("manual");
    expect(scrollTo).not.toHaveBeenCalled();

    await act(() => intercept.mock.calls[0][0].handler());

    // First the old page, in case the browser moved it, then the new one.
    expect(scrollTo.mock.calls).toEqual([
      [0, 500],
      [0, 2672],
    ]);
  });

  it("starts at the top of a page it has not seen", async () => {
    mount();

    scrollPage(500);
    await act(() => pressBack().mock.calls[0][0].handler());

    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  it("leaves the first page load to the browser", () => {
    mount();

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it.each([
    ["another document", { canIntercept: false }],
    ["an anchor on the same page", { hashChange: true }],
    ["a swipe the browser animated", { hasUAVisualTransition: true }],
  ])("leaves %s to the browser and the router", (_, details) => {
    mount();

    const intercept = pressBack(details);

    expect(intercept).not.toHaveBeenCalled();
    expect(router).toHaveBeenCalledTimes(1);
  });

  it("does not touch links", () => {
    mount();

    const intercept = navigate("home", "details", { navigationType: "push" });

    expect(intercept).not.toHaveBeenCalled();
  });

  it("stops listening once unmounted", () => {
    mount().unmount();

    const intercept = pressBack();

    expect(intercept).not.toHaveBeenCalled();
    expect(router).toHaveBeenCalledTimes(1);
  });

  it("stays out of the way without the Navigation API", () => {
    vi.stubGlobal("navigation", undefined);
    mount();

    window.dispatchEvent(new PopStateEvent("popstate"));

    expect(router).toHaveBeenCalledTimes(1);
  });

  it("stays out of the way without view transitions", () => {
    Reflect.deleteProperty(document, "startViewTransition");
    mount();

    const intercept = pressBack();

    expect(intercept).not.toHaveBeenCalled();
    expect(router).toHaveBeenCalledTimes(1);
  });
});
