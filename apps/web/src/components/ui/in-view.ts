/**
 * Tells whether an element is in view: once at the start, and whenever that changes. A busy browser reports several
 * changes in one go, the oldest first. Only the last one is still true.
 */
export function watchView(el: Element, tell: (inView: boolean) => void, options?: IntersectionObserverInit) {
  const io = new IntersectionObserver((changes) => tell(changes.at(-1)!.isIntersecting), options);
  io.observe(el);
  return io;
}
