// The portfolio's few interactions. No build step and no dependencies.
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the book in the hero: 36 frames of one full turn, rendered by the shop's own 3D engine ----------
{
  const N = 36, turn = $('turn'), book = $('book'), frames = [book.src];
  let at = 0, shown = 0, speed = 0, drag = null, raf = 0;
  const show = () => {
    const i = ((Math.round(at) % N) + N) % N;
    if (i === shown || !frames[i]) return;
    shown = i; book.src = frames[i];
    turn.setAttribute('aria-valuenow', i * 10); turn.setAttribute('aria-valuetext', i * 10 + ' degrees');
  };
  const coast = () => {
    raf = 0; at += speed; speed *= .94; show();
    if (Math.abs(speed) > .02) raf = requestAnimationFrame(coast);
  };
  const load = () => Promise.all(Array.from({ length: N - 1 }, (_, k) => {
    const im = new Image(), src = `assets/turn/${k + 1}.webp`; im.src = src;
    return im.decode().then(() => { frames[k + 1] = im.src; keep.push(im); }, () => {});
  }));
  const keep = [];   // decoded images stay in memory, so a turn never flickers
  const started = () => { $('hint').style.opacity = 0; };
  turn.addEventListener('pointerdown', e => {
    if (drag) return;
    drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; speed = 0; cancelAnimationFrame(raf); raf = 0;
    turn.setPointerCapture(e.pointerId);
  });
  turn.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = (e.clientX - drag.x) / turn.clientWidth * N * .8, dt = Math.max(1, e.timeStamp - drag.t);
    at += d; speed = d / dt * 16; drag.x = e.clientX; drag.t = e.timeStamp; show();
    if (d) started();
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.t > 60 || calm) speed = 0;
    speed = Math.max(-1.2, Math.min(1.2, speed)); drag = null;
    if (speed && !raf) raf = requestAnimationFrame(coast);
  };
  turn.addEventListener('pointerup', up); turn.addEventListener('pointercancel', up);
  turn.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!k) return;
    e.preventDefault(); speed = 0; at = Math.round(at) + k; show(); started();
  });
  // the other frames wait until the page has loaded; then the book swings a little to show that it turns
  addEventListener('load', () => load().then(() => {
    if (calm || drag || at) return;
    const t0 = performance.now(), swing = now => {
      if (drag || speed) return;
      const p = Math.min(1, (now - t0) / 2200); at = Math.sin(p * Math.PI) * 5 * (p < 1 ? 1 : 0); show();
      if (p < 1) requestAnimationFrame(swing);
    };
    requestAnimationFrame(swing);
  }));
}

// ---------- demos: play while on screen, with a pause button ----------
{
  const ICON = { pause: '<path d="M3 2h4v14H3zM11 2h4v14h-4z"/>', play: '<path d="M4 1.5v15L16.5 9z"/>' };
  const seen = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) v.pause(); else if (!v.dataset.off) v.play().catch(() => {});
  }), { threshold: .35 });
  for (const v of document.querySelectorAll('video')) {
    const b = document.createElement('button'); b.type = 'button';
    const draw = () => {
      const k = v.paused ? 'play' : 'pause';
      b.innerHTML = `<svg viewBox="0 0 18 18" aria-hidden="true">${ICON[k]}</svg>`; b.setAttribute('aria-label', k === 'play' ? 'Play the demo' : 'Pause the demo');
    };
    b.addEventListener('click', () => { if (v.paused) { delete v.dataset.off; v.play().catch(() => {}); } else { v.dataset.off = 1; v.pause(); } });
    v.addEventListener('play', draw); v.addEventListener('pause', draw);
    if (calm) v.dataset.off = 1;
    v.after(b); draw(); seen.observe(v);
  }
}

// ---------- the shelf ----------
$('shelf').innerHTML = Array.from({ length: 7 }, (_, i) => `<img src="assets/shelf-${i}.webp" width="370" height="464" alt="" loading="lazy">`).join('');

// ---------- batching: visits wait in memory and leave together ----------
{
  const EVERY = 3000, num = n => n.toLocaleString('en-GB');
  let visits = 0, shown = 0, waiting = 0, writes = 0, t0 = 0;
  const tick = now => {
    shown = calm ? visits : Math.min(visits, shown + Math.max(1, Math.ceil((visits - shown) / 9)));
    $('visits').textContent = num(shown);
    const p = Math.min(1, (now - t0) / EVERY);
    $('fill').style.transform = `scaleX(${p})`;
    if (p < 1) { requestAnimationFrame(tick); return; }
    writes++; $('writes').textContent = num(writes); $('visits').textContent = num(shown = visits);
    $('state').textContent = `${num(waiting)} visits written in one batch`; waiting = 0; $('fill').style.transform = '';
  };
  $('send').addEventListener('click', () => {
    if (!waiting) { t0 = performance.now(); requestAnimationFrame(tick); }
    visits += 1000; waiting += 1000; $('state').textContent = `${num(waiting)} waiting in memory`;
  });
}

// ---------- one cover, four languages ----------
{
  const NAME = { en: 'English', 'zh-hans': 'Simplified Chinese', 'zh-hant': 'Traditional Chinese', ja: 'Japanese' }, cover = $('cover');
  let want = 'en';
  $('langs').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    want = b.dataset.l;
    for (const x of $('langs').children) x.setAttribute('aria-pressed', x === b);
    const im = new Image(); im.src = `assets/cover-${want}.webp`; const l = want;
    await im.decode().catch(() => {});
    if (l === want) { cover.src = im.src; cover.alt = `The book's cover in ${NAME[l]}`; }
  });
}
}
