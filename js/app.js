import { render } from './screen.js';
import { esc } from './util.js';

const view = document.getElementById('view');
render(view).catch((e) => {
  view.innerHTML = `<div class="card"><h3>Impossible d’ouvrir le bocal</h3><p class="small muted">${esc(e?.message || e)}</p></div>`;
});

// Demande au navigateur de ne pas effacer les données en cas de manque de place
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
