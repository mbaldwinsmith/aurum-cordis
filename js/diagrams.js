'use strict';

// A single native dialog for all the plates on the page. The high resolution
// asset is requested only when opened. A scrollable viewport supports keyboard
// panning, touch dragging and ordinary browser zoom.
(() => {
  const initialise = () => {
    const panel = document.querySelector('.wheel-info');
    if (panel) {
      panel.setAttribute('aria-live', 'polite');
      panel.setAttribute('aria-atomic', 'true');
    }
    if (!window.HTMLDialogElement?.prototype.showModal) return;
    const plates = document.querySelectorAll('img[alt]:not([alt=""]), .triangle-svg');
    if (!plates.length) return;
    const viewer = document.createElement('dialog');
    viewer.className = 'plate-viewer';
    viewer.setAttribute('aria-label', 'Enlarged illustration');
    viewer.innerHTML = `
      <div class="plate-tools">
        <button type="button" aria-label="Zoom out">−</button>
        <button type="button" aria-label="Fit illustration">Fit</button>
        <button type="button" aria-label="Zoom in">+</button>
        <button type="button" autofocus>Close</button>
      </div>
      <div class="plate-window" tabindex="0" role="region" aria-label="Illustration, scroll to pan"></div>
      <p class="plate-caption"></p>`;
    document.body.append(viewer);
    const frame = viewer.querySelector('.plate-window');
    const caption = viewer.querySelector('.plate-caption');
    const [minus, fit, plus, close] = viewer.querySelectorAll('button');
    let zoom = 1;
    function scale(next) {
      // Retain the centre of the visible area when zooming.
      const x = (frame.scrollLeft + frame.clientWidth / 2) / frame.scrollWidth;
      const y = (frame.scrollTop + frame.clientHeight / 2) / frame.scrollHeight;
      zoom = Math.min(4, Math.max(1, next));
      frame.style.setProperty('--plate-size', zoom * 100 + '%');
      frame.scrollLeft = frame.scrollWidth * x - frame.clientWidth / 2;
      frame.scrollTop = frame.scrollHeight * y - frame.clientHeight / 2;
      minus.disabled = zoom === 1;
      plus.disabled = zoom === 4;
    }
    minus.onclick = () => scale(zoom - 1);
    plus.onclick = () => scale(Math.floor(zoom) + 1);
    fit.onclick = () => scale(1);
    close.onclick = () => viewer.close();
    viewer.onclose = () => frame.replaceChildren();
    viewer.onclick = (event) => {
      if (event.target === viewer) viewer.close();
    };
    viewer.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === '+' || event.key === '=') scale(Math.floor(zoom) + 1);
      if (event.key === '-') scale(zoom - 1);
    });

    plates.forEach((plate) => {
      if (plate.closest('a, button, nav, footer, .stage-indicator, [aria-hidden="true"]')) return;
      const raster = plate instanceof HTMLImageElement;
      const name = plate.alt || plate.getAttribute('aria-label') ||
        plate.parentElement.getAttribute('aria-label') || 'Diagram';
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-label', 'Enlarge ' + name);
      if (raster) {
        const item = plate.closest('picture') || plate;
        button.className = 'plate-open';
        item.before(button);
        button.append(item);
      } else {
        button.className = 'diagram-open';
        button.textContent = 'Enlarge diagram';
        plate.after(button);
      }
      button.addEventListener('click', () => {
        const copy = raster ? new Image() : plate.cloneNode(true);
        if (raster) {
          copy.alt = name;
          copy.onerror = () => {
            copy.onerror = null;
            copy.src = plate.currentSrc;
          };
          copy.src = plate.dataset.full || plate.src;
        } else {
          copy.removeAttribute('id');
          copy.removeAttribute('aria-hidden');
          copy.setAttribute('aria-label', name);
          copy.setAttribute('role', 'img');
        }
        frame.replaceChildren(copy);
        caption.textContent = name;
        viewer.showModal();
        scale(!raster && innerWidth < 500 ? 1.36 : 1);
      });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialise);
  else initialise();
})();
