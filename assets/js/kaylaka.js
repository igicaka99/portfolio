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
  // On touch screens the cover stays in the vertical reading flow.
  // Native sideways scrolling keeps page scrolling and pinch zoom intact.
  const phone = matchMedia('(max-width:809px), (hover:none) and (pointer:coarse) and (max-height:520px)');
  const strip = document.createElement('div');
  strip.className = 'kaylaka-strip';
  strip.id = 'kaylaka-posts';
  strip.tabIndex = 0;
  strip.setAttribute('role','region');
  strip.setAttribute('aria-label',document.documentElement.lang.startsWith('bg')
    ? 'Публикации в социалните мрежи' : 'Social media posts');
  const controls = document.createElement('div');
  controls.className = 'kaylaka-controls';
  const buttons = posts.map((post,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls',strip.id);
    button.setAttribute('aria-label',post.dataset.alt || post.querySelector('img').alt);
    button.addEventListener('click',() => {
      const left = post.offsetLeft - (strip.clientWidth - post.offsetWidth) / 2;
      strip.scrollTo({left,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
    });
    controls.append(button);
    return button;
  });
  let current = -1;
  function mark(index) {
    if (current === index) return;
    buttons[current]?.removeAttribute('aria-current');
    buttons[index].setAttribute('aria-current','true');
    current = index;
  }
  strip.addEventListener('scroll',() => {
    const center = strip.scrollLeft + strip.clientWidth/2;
    const index = posts.findIndex(post => center < post.offsetLeft + post.offsetWidth);
    mark(index < 0 ? posts.length - 1 : index);
  },{passive:true});

  strip.addEventListener('keydown',event => {
    if (event.target !== strip || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const last = posts.length - 1;
    const target = {ArrowLeft:current-1, ArrowRight:current+1, Home:0, End:last}[event.key];
    if (!Number.isInteger(target)) return;
    event.preventDefault();
    buttons[Math.max(0,Math.min(last,target))].click();
  });

  function arrange() {
    if (strip.isConnected && !phone.matches) {
      nearby.disconnect();
      strip.replaceWith(...posts);
      controls.remove();
    }
    if (track.isConnected && !desktop.matches) {
      nearby.disconnect();
      sizes.disconnect();
      window.removeEventListener('scroll',render);
      window.removeEventListener('resize',measure);
      window.removeEventListener('pageshow',measure);
      panel.removeEventListener('focusin',reveal);
      feed.replaceWith(...posts);
      track.replaceWith(panel);
    }
    if (phone.matches && !strip.isConnected) {
      panel.append(strip,controls);
      strip.append(...posts);
      nearby.observe(panel);
      mark(0);
    } else if (desktop.matches && !track.isConnected) {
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
    }
  }
  phone.addEventListener('change',arrange);
  desktop.addEventListener('change',arrange);
  arrange();
})();
