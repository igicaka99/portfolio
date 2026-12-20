// The page owns the scroll. The sticky panel releases as soon as the last
// post reaches the bottom inset. No nested wheel or touch handling.
(() => {
  const panel = document.querySelector('[data-case="kaylaka-gardens"] .panel.social');
  if (!panel || !CSS.supports('width','1cqi') || !CSS.supports('overflow','clip')) return;
  const [cover, ...posts] = panel.querySelectorAll(':scope > .fig');
  if (!cover || posts.length < 2) return;

  const desktop = matchMedia('(min-width:810px) and (min-height:500px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const track = document.createElement('div');
  const feed = document.createElement('div');
  track.className = 'kaylaka-track';
  feed.className = 'kaylaka-feed';
  const pace = 1.28;
  let start = 0, travel = 0, previous = -1;

  function render() {
    const y = Math.max(0, Math.min(travel, (window.scrollY - start) / pace));
    if (previous === y) return;
    previous = y;
    feed.style.transform = 'translate3d(0,' + (-y).toFixed(2) + 'px,0)';
  }

  function measure() {
    if (!track.isConnected) return;
    const frame = panel.offsetHeight;
    travel = Math.max(0,feed.offsetHeight - frame);
    track.style.height = (frame + travel * pace) + 'px';
    // Offset positions stay stable when the contact section covers the page.
    let origin = 0;
    for (let node = track; node; node = node.offsetParent) origin += node.offsetTop;
    start = origin - parseFloat(getComputedStyle(panel).top);
    render();
  }

  function reveal(event) {
    const target = event.target;
    // Restoring focus after the viewer closes must not move the page.
    if (!target.matches('.fig:focus-visible') || event.relatedTarget?.closest('.lb')) return;
    const rect = target.getBoundingClientRect();
    const frame = panel.getBoundingClientRect();
    if (rect.top >= Math.max(74,frame.top) && rect.bottom <= Math.min(innerHeight,frame.bottom)) return;
    const middle = target.offsetTop + (target.offsetHeight - panel.clientHeight) / 2;
    const y = target === cover ? 0 : Math.max(0,Math.min(travel,middle));
    const top = Math.round(start + y * pace);
    if (window.__lenis) window.__lenis.scrollTo(top,{immediate:true,force:true});
    else window.scrollTo({top,behavior:'instant'});
  }

  // Native lazy loading may leave the clipped third post blank until it moves.
  const nearby = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    nearby.disconnect();
    for (const image of panel.querySelectorAll('img')) image.loading = 'eager';
  }, {rootMargin:'100% 0px'});
  const sizes = new ResizeObserver(measure);
  function arrange() {
    if (desktop.matches === track.isConnected) return;
    if (desktop.matches) {
      panel.before(track);
      track.append(panel);
      panel.append(feed);
      feed.append(...posts);
      measure();
      nearby.observe(track);
      sizes.observe(panel);
      sizes.observe(feed);
      sizes.observe(panel.closest('.project'));
      window.addEventListener('scroll',render,{passive:true});
      window.addEventListener('resize',measure);
      window.addEventListener('pageshow',measure);
      panel.addEventListener('focusin',reveal);
    } else {
      nearby.disconnect();
      sizes.disconnect();
      window.removeEventListener('scroll',render);
      window.removeEventListener('resize',measure);
      window.removeEventListener('pageshow',measure);
      panel.removeEventListener('focusin',reveal);
      feed.replaceWith(...posts);
      track.replaceWith(panel);
    }
  }
  desktop.addEventListener('change',arrange);
  arrange();
})();
