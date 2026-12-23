// Blue "?" dots on the lecture slides. Each one opens a short explanation of its
// slide; the text is in slide-notes/lecture-N.js, keyed by slide number.
const DOT_MARGIN = 19;
const PATCH_RADIUS = 17;
const SEARCH_DISTANCE = 180;

// Remembered while moving between lectures.
let dotsVisible = true;

const clamp = (value, low, high) => Math.max(low, Math.min(Math.max(low, high), value));

// Start beside the text nearest the middle of the slide.
async function textAnchor(page) {
  const { width, height } = page.getViewport({ scale: 1 });
  const { items } = await page.getTextContent();
  let best = null;
  for (const item of items) {
    const length = item.str?.trim().length ?? 0;
    if (length <= 12) continue;
    const y = 1 - item.transform[5] / height;
    if (y < .18 || y > .82) continue;
    const score = Math.abs(y - .48) - Math.min(length, 80) / 1000;
    if (!best || score < best.score) best = { score, x: clamp((item.transform[4] + item.width) / width + .04, .12, .82), y };
  }
  return best || { x: .7, y: .45 };
}

// Spiral outwards from the anchor to the closest blank patch, so the dot covers
// as little of the slide as possible.
function nearestWhitePatch(canvas, anchor) {
  const context = canvas.getContext('2d');
  const width = parseFloat(canvas.style.width);
  const height = parseFloat(canvas.style.height);
  const ratio = canvas.width / width;
  const start = {
    x: clamp(anchor.x * width, DOT_MARGIN, width - DOT_MARGIN),
    y: clamp(anchor.y * height, DOT_MARGIN, height - DOT_MARGIN),
  };
  const reach = SEARCH_DISTANCE + PATCH_RADIUS;
  const left = Math.max(0, Math.floor((start.x - reach) * ratio));
  const top = Math.max(0, Math.floor((start.y - reach) * ratio));
  const right = Math.min(canvas.width, Math.ceil((start.x + reach) * ratio));
  const bottom = Math.min(canvas.height, Math.ceil((start.y + reach) * ratio));
  if (right <= left || bottom <= top) return start;
  const { data, width: stride } = context.getImageData(left, top, right - left, bottom - top);

  function whiteFraction(x, y) {
    const radius = PATCH_RADIUS * ratio;
    const step = Math.max(1, Math.round(2 * ratio));
    let white = 0;
    let total = 0;
    for (let py = Math.max(top, Math.round(y * ratio - radius)); py < Math.min(bottom, y * ratio + radius); py += step) {
      for (let px = Math.max(left, Math.round(x * ratio - radius)); px < Math.min(right, x * ratio + radius); px += step) {
        const i = ((py - top) * stride + px - left) * 4;
        if (data[i + 3] < 16 || (data[i] > 242 && data[i + 1] > 242 && data[i + 2] > 242)) white++;
        total++;
      }
    }
    return total ? white / total : 0;
  }

  let best = { ...start, score: -Infinity };
  for (let distance = 0; distance <= SEARCH_DISTANCE; distance += 12) {
    for (let direction = 0; direction < (distance ? 16 : 1); direction++) {
      const angle = direction * Math.PI / 8;
      const x = start.x + Math.cos(angle) * distance;
      const y = start.y + Math.sin(angle) * distance;
      if (x < DOT_MARGIN || x > width - DOT_MARGIN || y < DOT_MARGIN || y > height - DOT_MARGIN) continue;
      const fraction = whiteFraction(x, y);
      if (fraction >= .985) return { x, y };
      const score = fraction - distance / 900;
      if (score > best.score) best = { x, y, score };
    }
  }
  return best;
}

export function createSlideNotes({ lecture, scroll, toggle }) {
  const loaded = import(`./slide-notes/lecture-${lecture}.js`).then(module => module.default).catch(error => {
    console.error('Slide explanations could not be loaded.', error);
    return {};
  });
  let open = null;

  function position() {
    if (!open) return;
    const { dot, popover } = open;
    const pane = scroll.getBoundingClientRect();
    const spot = dot.getBoundingClientRect();
    if (spot.bottom < pane.top || spot.top > pane.bottom || spot.right < pane.left || spot.left > pane.right) { close(); return; }
    const area = {
      left: Math.max(pane.left, 0) + 8,
      top: Math.max(pane.top, 0) + 8,
      right: Math.min(pane.left + scroll.clientWidth, window.innerWidth) - 8,
      bottom: Math.min(pane.top + scroll.clientHeight, window.innerHeight) - 8,
    };
    const width = Math.min(380, area.right - area.left);
    popover.style.width = `${width}px`;
    popover.style.maxHeight = `${Math.max(120, Math.min(360, area.bottom - area.top))}px`;
    const height = popover.offsetHeight;
    // A small overlap lets the pointer cross from the dot to the text.
    const x = spot.right - 5 + width <= area.right ? spot.right - 5 : spot.left + 5 - width;
    const y = spot.bottom - 5 + height <= area.bottom ? spot.bottom - 5 : spot.top + 5 - height;
    popover.style.left = `${clamp(x, area.left, area.right - width)}px`;
    popover.style.top = `${clamp(y, area.top, area.bottom - height)}px`;
  }

  function close() {
    if (!open) return;
    open.root.classList.remove('is-open');
    open.dot.setAttribute('aria-expanded', 'false');
    open.popover.hidden = true;
    open = null;
  }

  function show(note, pinned) {
    if (open?.root !== note.root) {
      close();
      open = { ...note, pinned: false };
      note.root.classList.add('is-open');
      note.dot.setAttribute('aria-expanded', 'true');
      note.popover.hidden = false;
      note.popover.scrollTop = 0;
    }
    open.pinned ||= pinned;
    position();
  }

  function build(pageNumber, text) {
    const root = document.createElement('div');
    root.className = 'slide-note';
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'slide-note-dot';
    dot.textContent = '?';
    dot.setAttribute('aria-label', `Explanation for slide ${pageNumber}`);
    dot.setAttribute('aria-describedby', `slide-note-${pageNumber}`);
    dot.setAttribute('aria-expanded', 'false');
    const popover = document.createElement('div');
    popover.className = 'slide-note-popover';
    popover.id = `slide-note-${pageNumber}`;
    popover.setAttribute('role', 'tooltip');
    popover.hidden = true;
    const heading = document.createElement('strong');
    heading.textContent = `Slide ${pageNumber} explained`;
    const body = document.createElement('p');
    body.textContent = text;
    popover.append(heading, body);
    root.append(dot, popover);

    const note = { root, dot, popover };
    const isOpen = () => open?.root === root;
    root.addEventListener('mouseenter', () => show(note, false));
    root.addEventListener('mouseleave', () => { if (isOpen() && !open.pinned) close(); });
    dot.addEventListener('focus', () => { if (dot.matches(':focus-visible')) show(note, false); });
    dot.addEventListener('blur', () => { if (isOpen() && !open.pinned && !root.matches(':hover')) close(); });
    dot.addEventListener('click', () => { if (isOpen() && open.pinned) close(); else show(note, true); });
    return root;
  }

  async function add({ page, pageNumber, slot, canvas, isCurrent }) {
    const text = (await loaded)[pageNumber];
    if (!text) return;
    const anchor = await textAnchor(page).catch(() => ({ x: .7, y: .45 }));
    if (!isCurrent()) return;
    const spot = nearestWhitePatch(canvas, anchor);
    const root = build(pageNumber, text);
    root.style.left = `${spot.x}px`;
    root.style.top = `${spot.y}px`;
    slot.append(root);
  }

  function showToggle() {
    scroll.classList.toggle('notes-hidden', !dotsVisible);
    toggle.textContent = dotsVisible ? 'Hide explanation dots' : 'Show explanation dots';
  }

  function onToggle() { dotsVisible = !dotsVisible; close(); showToggle(); }
  function onKeydown(event) { if (event.key === 'Escape') close(); }
  function onPointerdown(event) { if (open && !open.root.contains(event.target)) close(); }

  toggle.addEventListener('click', onToggle);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('pointerdown', onPointerdown);
  scroll.addEventListener('scroll', position, { passive: true });
  window.addEventListener('scroll', position, { passive: true });
  window.addEventListener('resize', position);
  showToggle();

  return {
    add,
    close,
    destroy() {
      close();
      document.removeEventListener('keydown', onKeydown);
      document.removeEventListener('pointerdown', onPointerdown);
      scroll.removeEventListener('scroll', position);
      window.removeEventListener('scroll', position);
      window.removeEventListener('resize', position);
    },
  };
}
