'use strict';
(() => {
  const install = document.querySelector('#install-book');
  const status = document.querySelector('#offline-book');
  const root = new URL('../', document.currentScript.src);
  if (install) window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    install.hidden = false;
    install.onclick = async () => {
      install.hidden = true;
      await event.prompt();
    };
  });
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register(new URL('sw.js', root)).then(() =>
    navigator.serviceWorker.ready
  ).then(() => {
    if (status) status.textContent = 'Ready to read offline. Full-resolution plates and the EPUB download need a connection.';
  }).catch(() => {
    if (status) status.textContent = 'Offline storage unavailable. Download the EPUB to keep a copy.';
  });
})();
