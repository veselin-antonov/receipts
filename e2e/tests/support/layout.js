/**
 * How many CSS pixels the page is wider than the window: 0 when nothing
 * scrolls sideways.
 */
export function horizontalOverflow(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
}
