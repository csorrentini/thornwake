import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/700.css';
import './ui/style.css';
import { subscribe } from './engine/game';
import { initSound } from './ui/sound';
import { artUrls, render } from './ui/app';

initSound();
subscribe(render);
render();

// Offline support and home-screen install. Only in the built game, so development never serves stale files.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    // Once the page is up, quietly fetch every picture not yet stored, so the whole game works offline.
    const keepAll = async () => {
      const cache = await caches.open('thornwake-v1');
      for (const url of artUrls()) {
        if (!(await cache.match(url))) await cache.add(url).catch(() => {});
      }
    };
    setTimeout(() => { keepAll().catch(() => {}); }, 4000);
  });
}
window.addEventListener('hashchange', render);

// In development only: a handle for checking the running game from the browser console.
if (import.meta.env.DEV) {
  void Promise.all([import('./engine/game'), import('./ui/sound')]).then(([engine, sound]) => {
    (window as unknown as { __tw: unknown }).__tw = { engine, sound };
  });
}
