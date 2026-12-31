(() => {
const $ = s => document.querySelector(s);
const C = CONFIG;
const stage = $('#stage'), view = $('#view'), sizer = $('#sizer'), feed = $('#feed'), clip = $('#clip');
const slot = $('#slot'), back = $('#back'), pathEl = $('#paper path');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const d = s => `style="--d:${s.toFixed(3)}s"`;
let current = null, timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

/* ---------- background dots ---------- */
(() => {
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let c = '';
  for (let i = 0; i < 70; i++) c += `<ellipse cx="${r()*600|0}" cy="${r()*600|0}" rx="${3+r()*12|0}" ry="${4+r()*15|0}" fill="#ffd9d0" opacity="${(.012+r()*.03).toFixed(3)}"/>`;
  $('#bg').style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">${c}</svg>`)}")`;
})();

/* ---------- zigzag receipt ---------- */
const jitter = i => (Math.sin(i * 91.7) * 43758.5453 % 1) * 2.4;
function zigzag(x, y, w, h) {
  const D = 16, pts = []; let k = 0;
  const edge = (ax, ay, bx, by, nx, ny, n) => {
    for (let i = 0; i < n * 2; i++) {
      const t = i / (n * 2), depth = (i % 2 ? D : 0) + jitter(++k);
      pts.push([ax + (bx - ax) * t + nx * depth, ay + (by - ay) * t + ny * depth]);
    }
  };
  const nx = Math.round(w / 38), ny = Math.max(1, Math.round(h / 38));
  edge(x, y, x + w, y, 0, 1, nx);
  edge(x + w, y, x + w, y + h, -1, 0, ny);
  edge(x + w, y + h, x, y + h, 0, -1, nx);
  edge(x, y + h, x, y, 1, 0, ny);
  return 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
}
let rect = [72, 305, 576, 800], raf;
function paperTo(target, ms) {
  cancelAnimationFrame(raf);
  const from = rect.slice(), t0 = performance.now();
  const step = now => {
    const p = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1;
    const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    rect = from.map((v, i) => v + (target[i] - v) * e);
    pathEl.setAttribute('d', zigzag(...rect));
    if (p < 1) raf = requestAnimationFrame(step);
  };
  step(t0);
}

/* ---------- fit to any screen ---------- */
let letterHeight = 1400;
function fit(animate) {
  const vw = view.clientWidth || innerWidth, vh = innerHeight;
  const s = Math.min(vw / 720, vh / 1040);
  const letter = current === 'letter';
  stage.classList.toggle('move', !!animate);
  stage.style.transform = `translate(${(vw - 720 * s) / 2}px, ${letter ? 0 : vh / 2 - 670 * s}px) scale(${s})`;
  view.classList.toggle('scroll', letter);
  sizer.style.height = letter ? Math.max(vh, letterHeight * s) + 'px' : '100%';
}
addEventListener('resize', () => fit(false));

/* ---------- photo slots ---------- */
const slotHTML = (name, style = '', cls = '') =>
  `<div class="photo ${cls}" data-photo="${name}" style="${style}"><small>add<br>${name}.jpg</small></div>`;
function loadPhotos(root) {
  root.querySelectorAll('[data-photo]').forEach(el => {
    const list = ['jpg','jpeg','png','webp','JPG','JPEG','PNG'];
    const next = i => {
      if (i >= list.length) return;
      const url = `photos/${el.dataset.photo}.${list[i]}`, img = new Image();
      img.onload = () => { el.style.backgroundImage = `url("${url}")`; el.classList.add('loaded'); };
      img.onerror = () => next(i + 1);
      img.src = url;
    };
    next(0);
  });
}

/* ---------- icons ---------- */
const STAR = 'M50 25 56.5 41 74 42.5 60.7 54 64.8 71 50 61.8 35.2 71 39.3 54 26 42.5 43.5 41Z';
const starSVG = (bg, fg) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${bg}"/><path d="${STAR}" fill="${fg}" stroke="${fg}" stroke-width="2" stroke-linejoin="round"/></svg>`;
const arrowSVG = p => `<svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="25" fill="#631b1e"/><path d="${p}" fill="none" stroke="#fbdac3" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const markSVG = p => `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="15" fill="#fbdac3"/><path d="${p}" fill="none" stroke="#5e2624" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
back.innerHTML = starSVG('#fbdac3', '#561719');

/* ---------- word-by-word text ---------- */
function typed(text, start, step) {
  let i = 0;
  return text.split(/\n\s*\n/).map(p =>
    '<p>' + p.trim().split(/\s+/).map(w => `<span class="w" ${d(start + step * i++)}>${esc(w)}</span>`).join(' ') + '</p>'
  ).join('');
}

/* ---------- page 1: happy new year ---------- */
function buildIntro() {
  const reveal = [ // hand-drawn mask strokes: path, delay, duration
    ['M175 570 C240 450 260 640 320 540 S400 640 450 540 S560 500 530 620', .45, 1.45],
    ['M230 690 C290 620 330 730 370 660 S450 710 500 640', .55, 1.2],
    ['M180 760 C240 670 270 880 330 750 S420 800 470 730 S590 740 545 830', .6, 1.4],
    ['M185 860 C260 790 330 910 400 850 S520 810 470 885', .9, 1.1],
    ['M300 480 L440 470', .5, .5], ['M140 650 L215 710', .7, .7], ['M580 650 L505 710', .7, .7]
  ];
  const ray = (x1,y1,x2,y2) => `M${x1} ${y1}L${x2} ${y2}`;
  const rays = [ray(366,437,366,416),ray(343,447,324,434),ray(390,447,408,432),ray(330,468,304,460),ray(403,468,431,458),ray(332,490,309,496),ray(401,490,425,496),
    ray(196,672,150,650),ray(192,690,146,694),ray(204,664,190,644),ray(525,672,575,655),ray(522,690,574,700),ray(514,662,534,645),ray(524,712,547,724)].join('');
  const word = (t,x,y,size,rot) => `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" font-family="Calli" font-weight="700" font-size="${size}" text-anchor="middle" fill="#54161a" stroke="#54161a" stroke-width="3">${t}</text>`;
  $('#p-intro').innerHTML = `<svg id="lettering" viewBox="0 0 720 1280">
    <defs><filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
    <mask id="ink" maskUnits="userSpaceOnUse" x="0" y="0" width="720" height="1280"><g filter="url(#soft)" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="135">
    ${reveal.map(r => `<path class="draw" d="${r[0]}" pathLength="1" stroke-dasharray="1 2" style="animation:draw ${r[2]}s ${r[1]}s both ease-in-out"/>`).join('')}
    </g></mask></defs>
    <style>@keyframes draw{from{stroke-dashoffset:1.3}to{stroke-dashoffset:0}}</style>
    <g mask="url(#ink)">
      <path d="M366 446 Q371 473 392 479 Q371 486 366 513 Q361 486 340 479 Q361 473 366 446Z" fill="#54161a"/>
      <path d="${rays}" stroke="#54161a" stroke-width="7" stroke-linecap="round" fill="none"/>
      ${word('happy',357,600,156,-4)}${word('new',355,696,116,-4)}${word('Year',350,790,156,-4)}
      <g fill="none" stroke="#54161a" stroke-width="7" stroke-linecap="round">
        <path d="M404 517 C440 530 462 482 512 484 C556 488 562 540 530 560"/>
        <path d="M222 548 C190 505 150 535 172 556 C184 568 206 556 196 545"/>
        <path d="M480 790 C500 842 576 835 570 786 C566 752 522 762 530 788 C534 800 548 796 546 787"/>
        <path d="M270 810 C200 800 165 870 215 878 C275 885 340 822 420 820 C500 818 505 880 440 880 C385 880 340 825 290 848 C260 866 290 896 325 888 C360 880 385 862 410 890"/>
      </g>
    </g></svg>`;
}

/* ---------- other pages ---------- */
function buildNote() {
  $('#p-note').innerHTML = `<h1 class="a c title fade" ${d(.1)}>${esc(C.note.title)}</h1><div class="a mono" id="noteBody">${typed(C.note.body, .35, .03)}</div>`;
}
function buildGifts() {
  const pos = [[124,490],[374,490],[124,742],[374,742]], go = ['wrapped','highlights','bucket','letter'];
  $('#p-gifts').innerHTML = `<h1 class="a c fade" ${d(.05)}>${esc(C.gifts.title)}</h1><h2 class="a c fade" ${d(.15)}>${esc(C.gifts.subtitle)}</h2>` +
    pos.map((p, i) => `<button class="tile pop" style="left:${p[0]}px;top:${p[1]}px;--d:${(.4 + i * .2).toFixed(2)}s" data-go="${go[i]}" aria-label="Open ${go[i]}">${esc(C.gifts.digits[i])}</button>`).join('');
}
function buildWrapped() {
  const w = C.wrapped;
  const box = (x, y, wd, label, value, delay) => `<div class="box fade" style="left:${x}px;top:${y}px;width:${wd}px;--d:${delay}s"><b>${esc(label)}</b><div><span class="val"><span>${esc(value)}</span></span></div></div>`;
  $('#p-wrapped').innerHTML = `<h1 class="a c title big fade">${esc(w.title)}</h1>
    <div class="sub fade" style="top:392px;--d:.05s">${esc(w.subtitle)}</div>
    ${box(109,441,199,w.togetherLabel,w.together,.15)}${box(327,441,285,w.memoryLabel,w.memory,.3)}
    ${box(109,596,285,w.phraseLabel,w.phrase,.5)}${box(412,596,200,w.showLabel,w.show,.65)}
    <div class="songs fade" ${d(.85)}><b>${esc(w.songsLabel)}</b>${[23,178,333].map((x, i) =>
      `<div class="album fade" style="left:${x}px;--d:${(.95 + i * .12).toFixed(2)}s">${slotHTML('album' + (i + 1))}<em>${esc(w.artists[i])}</em></div>`).join('')}</div>`;
  loadPhotos($('#p-wrapped'));
}

let slide = 0, auto = null;
function buildHighlights() {
  const h = C.highlights, n = h.captions.length;
  const caption = text => {
    const lines = text.split('\n').map(l => l.trim().split(/\s+/)), first = lines[0].length;
    let k = 0;
    // first line types from the line break backwards, the rest forwards (as in the reference)
    return lines.map((ws, li) => '<div>' + ws.map((w, i) => {
      const order = li === 0 ? first - 1 - i : first - 1 + k++;
      return `<span ${d(.35 + order * .045)}>${esc(w)}</span>`;
    }).join(' ') + '</div>').join('');
  };
  const dotX = i => 360 - (n * 35 - 9) / 2 + i * 35;
  $('#p-highlights').innerHTML = `<h1 class="a c title big fade">${esc(h.title)}</h1>
    <div class="sub fade" style="top:411px;--d:.05s">${esc(h.subtitle)}</div>
    <div class="fade" ${d(.2)}>${h.captions.map((t, i) => `<div class="card">${slotHTML('highlight' + (i + 1))}<div class="cap">${caption(t)}</div></div>`).join('')}</div>
    <button class="round arrow" style="left:95px" data-dir="-1" aria-label="Previous photo">${arrowSVG('M29 15 19 25 29 35')}</button>
    <button class="round arrow" style="left:575px" data-dir="1" aria-label="Next photo">${arrowSVG('M21 15 31 25 21 35')}</button>
    ${h.captions.map((_, i) => `<button class="dot fade" style="left:${dotX(i)}px" data-dot="${i}" aria-label="Photo ${i + 1}"></button>`).join('')}`;
  loadPhotos($('#p-highlights'));
  slide = 0;
  paintSlide(1);
}
function paintSlide(dir, prev) {
  const cards = [...document.querySelectorAll('.card')];
  cards.forEach((c, i) => {
    c.classList.remove('cur', 'old', 'fromleft', 'toright');
    if (i === slide) {
      if (dir < 0) { c.style.transition = 'none'; c.classList.add('fromleft'); c.offsetWidth; c.style.transition = ''; c.classList.remove('fromleft'); }
      else c.offsetWidth;
      c.classList.add('cur');
    } else if (i === prev) c.classList.add(dir > 0 ? 'old' : 'toright');
  });
  document.querySelectorAll('.dot').forEach((e, i) => e.classList.toggle('cur', i === slide));
  clearTimeout(auto);
  if (C.highlights.autoplaySeconds > 0) auto = setTimeout(() => move(1), C.highlights.autoplaySeconds * 1000);
}
function move(dir, to) {
  if (current !== 'highlights') return;
  const n = C.highlights.captions.length, prev = slide;
  slide = to !== undefined ? to : (slide + dir + n) % n;
  if (slide !== prev) paintSlide(dir, prev);
}

const store = {
  get() { try { return JSON.parse(localStorage.getItem('bucket') || '{}'); } catch { return {}; } },
  set(v) { try { localStorage.setItem('bucket', JSON.stringify(v)); } catch {} }
};
function buildBucket() {
  const b = C.bucket, saved = store.get();
  const step = Math.min(55.6, 556 / b.items.length);
  $('#p-bucket').innerHTML = `<h1 class="a c title big fade">${esc(b.title)}</h1>
    <div class="sub fade" style="top:384px;--d:.05s">${esc(b.subtitle)}</div>` +
    b.items.map((t, i) => `<div class="item rise" style="top:${439 + i * step}px;--d:${(.15 + i * .07).toFixed(2)}s"><span>${esc(t)}</span>
      <button class="mark yes" data-i="${i}" data-v="yes" aria-label="Done" aria-pressed="${saved[i] === 'yes'}">${markSVG('M8.5 15.5 13 20 21.5 11')}</button>
      <button class="mark no" data-i="${i}" data-v="no" aria-label="Not done" aria-pressed="${saved[i] === 'no'}">${markSVG('M10 10 20 20M20 10 10 20')}</button></div>`).join('');
}
function buildLetter() {
  const l = C.letter;
  const video = l.youtubeId
    ? `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(l.youtubeId)}?playsinline=1&rel=0" title="Our song" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
    : `<div class="novideo"><i></i>add your song in config.js</div>`;
  $('#p-letter').innerHTML = `<h1 class="a c title fade">${esc(l.title)}</h1><h2 class="a c fade">${esc(l.subtitle)}</h2>
    <div class="a player fade" ${d(.2)}>${slotHTML('disc', '', 'disc fade')}<div class="video blur" ${d(.45)}>${video}</div></div>
    <div class="a rule fade" ${d(.6)}></div>
    <div class="mono" id="letterBody">${typed(l.body, .9, .01)}<p class="w" ${d(.9 + l.body.split(/\s+/).length * .01)}>${esc(l.signature)}</p></div>`;
  loadPhotos($('#p-letter'));
}

/* ---------- navigation ---------- */
const PAPER = [52, 210, 616, 848];
const builders = { note: buildNote, gifts: buildGifts, wrapped: buildWrapped, highlights: buildHighlights, bucket: buildBucket, letter: buildLetter };
function show(name) {
  if (name === current) return;
  clearTimeout(auto);
  const old = current && $('#p-' + current);
  current = name;
  if (old) {
    old.classList.remove('on');
    if (old.id === 'p-letter') later(() => { if (current !== 'letter') old.innerHTML = ''; }, 320); // stops the song
  }
  builders[name]();
  const page = $('#p-' + name);
  page.offsetWidth;
  page.classList.add('on');

  view.scrollTop = 0;
  if (name === 'letter') {
    const body = $('#letterBody');
    const bottom = body.offsetTop + body.offsetHeight + 55;
    paperTo([36, 20, 648, bottom - 20], 450);
    back.style.top = bottom + 30 + 'px';
    letterHeight = bottom + 140;
  } else {
    back.style.top = '';
    if (name === 'note') paperTo([72, 305, 576, 800], 0);
    else paperTo(PAPER, 450);
  }
  if (name !== 'note') { slot.classList.add('gone'); clip.classList.remove('printing'); }
  back.classList.toggle('on', ['wrapped','highlights','bucket','letter'].includes(name));
  fit(true);
}

stage.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'back') show('gifts');
  else if (t.id === 'star') {
    if (current === 'intro') { show('note'); }
    else if (current === 'note') { t.classList.add('hidden'); show('gifts'); }
  }
  else if (t.dataset.go) show(t.dataset.go);
  else if (t.dataset.dir) move(+t.dataset.dir);
  else if (t.dataset.dot) { const i = +t.dataset.dot; move(i > slide ? 1 : -1, i); }
  else if (t.dataset.v) {
    const on = t.getAttribute('aria-pressed') !== 'true';
    t.parentNode.querySelectorAll('.mark').forEach(m => m.setAttribute('aria-pressed', 'false'));
    t.setAttribute('aria-pressed', on);
    const saved = store.get(); if (on) saved[t.dataset.i] = t.dataset.v; else delete saved[t.dataset.i]; store.set(saved);
  }
});
addEventListener('keydown', e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); });
let touchX = null;
stage.addEventListener('touchstart', e => touchX = e.touches[0].clientX, { passive: true });
stage.addEventListener('touchend', e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX; touchX = null;
  if (Math.abs(dx) > 45) move(dx < 0 ? 1 : -1);
}, { passive: true });

/* ---------- start: the receipt prints ---------- */
function start() {
  // the star button lives outside the pages so it stays put between page 1 and 2
  const star = document.createElement('button');
  star.id = 'star'; star.className = 'round appear'; star.setAttribute('aria-label', 'Open');
  star.innerHTML = starSVG('#54161a', '#fbdac3');
  star.style.pointerEvents = 'auto';
  buildIntro();
  feed.appendChild(star);
  paperTo(rect, 0);
  clip.classList.add('printing');
  feed.classList.add('start');
  fit(false);
  feed.offsetWidth;
  requestAnimationFrame(() => {
    document.body.classList.add('on');
    slot.classList.add('on');
    feed.classList.add('print');
    feed.classList.remove('start');
    current = 'intro';
    $('#p-intro').classList.add('on');
  });
  later(() => clip.classList.remove('printing'), 2600);
}
Promise.race([
  Promise.all(['40px Lily','20px Hand','30px Thin','900 40px Wide','600 16px Mono','600 14px Label','700 60px Calli'].map(f => document.fonts.load(f))),
  new Promise(r => setTimeout(r, 2500))
]).then(start, start);
})();
