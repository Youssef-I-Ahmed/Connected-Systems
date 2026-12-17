// Tuning panel for the hero hover. Open the home page with ?tune in the address to show it.
// Each slider changes the effect live (hover a name for what it does); "Copy" copies a LENS line to paste into journey-run.js (or send over).
// The values also stay in the address bar, so a link keeps them.

const FIELDS = [
  ['r', 'Trail size', 0.01, 0.1, 0.002, 'how wide the trail is'],
  ['heal', 'Heal speed', 0.005, 0.12, 0.001, 'how fast the photo comes back'],
  ['density', 'Dot density', 0.2, 4, 0.05, 'how many dots peel off'],
  ['dot', 'Dot size', 0.2, 2.5, 0.05, 'size of the peeling dots'],
  ['push', 'Fly distance', 0, 0.5, 0.005, 'how far the dots fly'],
  ['lift', 'Lift', 0, 2, 0.05, 'how far they come towards you'],
  ['smear', 'Liquid', 0, 0.08, 0.001, 'how much the photo smears'],
  ['fade', 'Photo fade', 0, 1, 0.01, 'how much the photo gives way'],
];

export function mountTunePanel(LENS, apply) {
  const q = new URLSearchParams(location.search);
  FIELDS.forEach(([k]) => { if (q.has(k)) LENS[k] = +q.get(k); });
  apply();

  const el = document.createElement('div');
  el.className = 'tune';
  el.innerHTML = `<style>
    .tune{position:fixed;z-index:80;inset-block-start:84px;inset-inline-end:16px;inline-size:260px;max-block-size:calc(100vh - 100px);overflow:auto;padding:12px 14px 12px;border-radius:16px;
      background:rgb(17 23 39/.9);color:#fff;font:12px/1.3 Inter,system-ui,sans-serif;backdrop-filter:blur(10px);box-shadow:0 20px 40px -20px #0008}
    .tune h4{margin:0 0 10px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.7}
    .tune label{display:grid;grid-template-columns:1fr auto;gap:0 8px;margin-block-end:6px;cursor:help}
        .tune input{grid-column:1/-1;inline-size:100%;accent-color:#56CFF2;margin:0}
    .tune output{font-variant-numeric:tabular-nums;color:#56CFF2}
    .tune .row{display:flex;gap:6px;margin-block-start:4px}
    .tune button{flex:1;white-space:nowrap;border:0;border-radius:999px;padding:7px 10px;cursor:pointer;font:inherit;font-weight:600;background:#fff;color:#111727}
    .tune button.ghost{background:transparent;color:#fff;border:1px solid #fff4}
    .tune.min label,.tune.min .row{display:none}
  </style><h4>Hero hover · tune</h4>` +
    FIELDS.map(([k, name, min, max, step, hint]) =>
      `<label title="${hint}">${name}<output data-o="${k}"></output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}"></label>`).join('') +
    `<div class="row"><button type="button" data-a="copy">Copy</button><button type="button" class="ghost" data-a="reset">Reset</button><button type="button" class="ghost" data-a="min">–</button></div>`;
  document.body.appendChild(el);

  const start = { ...LENS };
  const show = () => FIELDS.forEach(([k]) => {
    el.querySelector(`[data-k="${k}"]`).value = LENS[k];
    el.querySelector(`[data-o="${k}"]`).textContent = (+LENS[k]).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  });
  const save = () => { const p = new URLSearchParams(location.search); FIELDS.forEach(([k]) => p.set(k, LENS[k])); history.replaceState(null, '', '?' + p); };
  show();
  el.addEventListener('input', (e) => { const k = e.target.dataset.k; if (!k) return; LENS[k] = +e.target.value; apply(); show(); save(); });
  el.addEventListener('click', (e) => {
    const a = e.target.dataset.a;
    if (a === 'copy') {
      const line = 'const LENS = { ' + Object.entries(LENS).map(([k, v]) => `${k}: ${+(+v).toFixed(3)}`).join(', ') + ' };';
      navigator.clipboard?.writeText(line); e.target.textContent = 'Copied ✓'; setTimeout(() => (e.target.textContent = 'Copy'), 1400);
    } else if (a === 'reset') { Object.assign(LENS, start); apply(); show(); save(); }
    else if (a === 'min') { el.classList.toggle('min'); e.target.textContent = el.classList.contains('min') ? '+' : '–'; }
  });
  // the panel sits over the page: keep its pointer moves from steering the hover
  el.addEventListener('pointermove', (e) => e.stopPropagation());
  return () => el.remove();
}
