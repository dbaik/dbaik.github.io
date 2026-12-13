import Lenis from 'lenis';

// Motion runs only when the inline head script set `.motion` (no reduced-motion preference).
const root = document.documentElement;
const motionAllowed = root.classList.contains('motion');

let lenis = null;
if (motionAllowed && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  // Lenis manages the `lenis*` classes on <html>; styles hook onto those.
  lenis = new Lenis({ autoRaf: true, lerp: 0.09 });

  // Same-page links glide to their target. Links whose click was already handled
  // (the project-notes triggers open the drawer) are left alone.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = decodeURIComponent(link.getAttribute('href').slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    // Lenis subtracts html scroll-padding-top, so the stop matches native anchor scrolling.
    // A link that also closes the drawer arrives while Lenis is stopped; restarting
    // later would reset this scroll, so restart first (start() is a no-op when running).
    lenis.start();
    lenis.scrollTo(target);
    history.pushState(null, '', `#${id}`);
  });

  // The case drawer scrolls on its own; pause page scrolling while it is open.
  const dialog = document.getElementById('case-drawer');
  if (dialog) {
    new MutationObserver(() => {
      if (dialog.open) lenis.stop();
      else lenis.start();
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }
}

// Films and process steps "develop" as they reach the viewport.
const developTargets = document.querySelectorAll('[data-develop]');
if (motionAllowed && 'IntersectionObserver' in window && developTargets.length) {
  root.classList.add('motion-develop');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-developed');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  developTargets.forEach(target => observer.observe(target));
}

export { lenis };
