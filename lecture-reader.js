import { createSlideNotes } from './slide-notes.js';

// A continuous PDF.js reader. Keeping the pages in one scroll container lets us
// identify the slide occupying the most space and update the related demo.
export function mountLectureReader({ item, file, initialSlide, onSlideChange }) {
  const scroll = document.getElementById('pdf-scroll');
  const number = document.getElementById('slide-number');
  const indicator = document.getElementById('slide-indicator');
  const previous = document.getElementById('slide-prev');
  const next = document.getElementById('slide-next');
  const zoomOut = document.getElementById('zoom-out');
  const zoomIn = document.getElementById('zoom-in');
  const zoomFit = document.getElementById('zoom-fit');
  const openPdf = document.querySelector('.reader-bar .button.primary');
  let activeSlide = initialSlide;
  let pageCount = item.pages;
  let zoom = 1;
  let aspectRatio = 4 / 3;
  let pdf = null;
  let loadingTask = null;
  let disposed = false;
  let renderVersion = 0;
  let scrollFrame = 0;
  const rendered = new Set();
  const rendering = new Map();
  const notes = createSlideNotes({ lecture: item.number, scroll, toggle: document.getElementById('notes-toggle') });

  function updateStatus(slide, updateAddress = true) {
    if (slide < 1 || slide > pageCount) return;
    const changed = slide !== activeSlide;
    activeSlide = slide;
    number.value = String(slide);
    indicator.textContent = `Slide ${slide} of ${pageCount}`;
    previous.disabled = slide === 1;
    next.disabled = slide === pageCount;
    openPdf.href = `${file}#page=${slide}`;
    if (changed) onSlideChange(slide);
    if (updateAddress && changed) {
      history.replaceState(null, '', `${location.pathname}${location.search}#lecture/${item.id}?slide=${slide}`);
    }
    ensureNearby();
  }

  async function renderPage(pageNumber) {
    if (!pdf || disposed || rendered.has(pageNumber) || rendering.has(pageNumber)) return;
    const slot = scroll.querySelector(`[data-page="${pageNumber}"]`);
    if (!slot) return;
    const version = renderVersion;
    const promise = (async () => {
      const page = await pdf.getPage(pageNumber);
      if (disposed || version !== renderVersion) return;
      const original = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: slot.clientWidth / original.width });
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width * pixelRatio));
      canvas.height = Math.max(1, Math.round(viewport.height * pixelRatio));
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `Slide ${pageNumber} of ${pageCount}`);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not create a slide canvas.');
      slot.append(canvas);
      const task = page.render({
        canvasContext: context,
        viewport,
        transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
      });
      rendering.set(pageNumber, { promise, task });
      await task.promise;
      if (disposed || version !== renderVersion) return;
      slot.querySelector('.pdf-page-loading')?.remove();
      rendered.add(pageNumber);
      void notes.add({ page, pageNumber, slot, canvas, isCurrent: () => !disposed && version === renderVersion });
    })();
    rendering.set(pageNumber, { promise, task: null });
    try { await promise; }
    catch (error) {
      if (!disposed && version === renderVersion && error?.name !== 'RenderingCancelledException') {
        const loading = slot.querySelector('.pdf-page-loading');
        if (loading) loading.textContent = `Slide ${pageNumber} could not be rendered. Open the PDF above to read it.`;
      }
    }
    finally {
      if (rendering.get(pageNumber)?.promise === promise) rendering.delete(pageNumber);
    }
  }

  function ensureNearby() {
    if (!pdf || disposed) return;
    for (let page = Math.max(1, activeSlide - 3); page <= Math.min(pageCount, activeSlide + 3); page++) {
      void renderPage(page);
    }
  }

  function visibleSlide() {
    const top = scroll.scrollTop;
    const bottom = top + scroll.clientHeight;
    let best = activeSlide;
    let mostVisible = 0;
    for (const slot of scroll.querySelectorAll('[data-page]')) {
      const overlap = Math.max(0, Math.min(bottom, slot.offsetTop + slot.offsetHeight) - Math.max(top, slot.offsetTop));
      if (overlap > mostVisible) { mostVisible = overlap; best = Number(slot.dataset.page); }
    }
    updateStatus(best);
  }

  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; if (!disposed) visibleSlide(); });
  }

  function goTo(slide, smooth = true) {
    const target = Math.max(1, Math.min(pageCount, Math.trunc(Number(slide))));
    if (!Number.isFinite(target)) return;
    const slot = scroll.querySelector(`[data-page="${target}"]`);
    if (!slot) return;
    updateStatus(target);
    scroll.scrollTo({ top: slot.offsetTop, behavior: smooth ? 'smooth' : 'instant' });
  }

  function resetRendered() {
    renderVersion++;
    notes.close();
    for (const entry of rendering.values()) entry.task?.cancel();
    rendering.clear();
    rendered.clear();
    for (const slot of scroll.querySelectorAll('[data-page]')) {
      slot.style.width = `${zoom * 100}%`;
      slot.replaceChildren();
      const loading = document.createElement('span');
      loading.className = 'pdf-page-loading';
      loading.textContent = `Rendering slide ${slot.dataset.page}…`;
      slot.append(loading);
    }
    zoomFit.textContent = `${Math.round(zoom * 100)}%`;
    zoomOut.disabled = zoom <= .75;
    zoomIn.disabled = zoom >= 2;
    goTo(activeSlide, false);
    ensureNearby();
  }

  function changeZoom(nextZoom) {
    zoom = Math.max(.75, Math.min(2, nextZoom));
    resetRendered();
  }

  const resizeObserver = new ResizeObserver(() => {
    if (pdf && !disposed) resetRendered();
  });
  resizeObserver.observe(scroll);
  scroll.addEventListener('scroll', onScroll, { passive: true });
  previous.addEventListener('click', () => goTo(activeSlide - 1));
  next.addEventListener('click', () => goTo(activeSlide + 1));
  number.addEventListener('change', () => goTo(number.value));
  number.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      goTo(number.value, false);
      number.blur();
    }
  });
  zoomOut.addEventListener('click', () => changeZoom(zoom - .25));
  zoomIn.addEventListener('click', () => changeZoom(zoom + .25));
  zoomFit.addEventListener('click', () => changeZoom(1));
  scroll.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(activeSlide + (event.key === 'ArrowRight' ? 1 : -1));
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      goTo(event.key === 'Home' ? 1 : pageCount);
    }
  });

  (async () => {
    try {
      const pdfjs = await import('./assets/pdfjs/pdf.min.mjs');
      if (disposed) return;
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('./assets/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
      loadingTask = pdfjs.getDocument({
        url: file,
        cMapUrl: new URL('./assets/pdfjs/cmaps/', import.meta.url).href,
        cMapPacked: true,
        standardFontDataUrl: new URL('./assets/pdfjs/standard_fonts/', import.meta.url).href,
        wasmUrl: new URL('./assets/pdfjs/wasm/', import.meta.url).href,
      });
      pdf = await loadingTask.promise;
      if (disposed) return;
      pageCount = pdf.numPages;
      number.max = String(pageCount);
      const firstPage = await pdf.getPage(1);
      const viewport = firstPage.getViewport({ scale: 1 });
      aspectRatio = viewport.width / viewport.height;
      scroll.innerHTML = Array.from({ length: pageCount }, (_, index) =>
        `<div class="pdf-page" data-page="${index + 1}" style="aspect-ratio:${aspectRatio};width:${zoom * 100}%"><span class="pdf-page-loading">Rendering slide ${index + 1}…</span></div>`
      ).join('');
      updateStatus(activeSlide, false);
      goTo(activeSlide, false);
    } catch (error) {
      if (!disposed) {
        scroll.innerHTML = '';
        const message = document.createElement('p');
        message.className = 'pdf-load-error';
        message.textContent = `Could not load these slides. Use Open PDF above. ${error.message || ''}`;
        scroll.append(message);
      }
    }
  })();

  return () => {
    disposed = true;
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    resizeObserver.disconnect();
    notes.destroy();
    scroll.removeEventListener('scroll', onScroll);
    for (const entry of rendering.values()) entry.task?.cancel();
    void loadingTask?.destroy();
  };
}
