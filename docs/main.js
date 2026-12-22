/* Hugh 的主页：一组卡片，每张都能碰一碰。动效用 anime.js 的弹簧，其余是 CSS。 */
(() => {
  'use strict';
  const { animate, stagger, spring } = self.anime;
  const { HAND, cat, heat, rhythm, curve } = self.Art;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const store = {
    get(k) { try { return localStorage.getItem('hugh-' + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('hugh-' + k, v); } catch (e) { /* 存不了就算了 */ } }
  };
  const soft = spring({ stiffness: 170, damping: 17 });
  const snappy = spring({ stiffness: 420, damping: 22 });

  /* ---------- 深浅色与配色 ---------- */
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const PALETTES = { accent: 'Accent', mono: 'Mono', thermal: 'Thermal' };
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : scheme.matches;

  function syncControls() {
    const dark = isDark(), p = root.dataset.palette || 'accent';
    root.classList.toggle('is-dark', dark);
    $('#mode-name').textContent = dark ? 'Dark' : 'Light';
    $('#t-mode').setAttribute('aria-pressed', dark);
    $('#pal-name').textContent = PALETTES[p];
    $$('#t-pal button').forEach((b, i) => {
      const on = b.dataset.p === p;
      b.setAttribute('aria-checked', on);
      if (on) $('#t-pal .ring').style.transform = `translateX(${i * 40}px)`;
    });
  }

  // 新画面从 (x, y) 以圆形铺开；浏览器不支持时直接切换
  function reveal(x, y, apply) {
    if (reduce || !document.startViewTransition) { apply(); syncControls(); return; }
    const vt = document.startViewTransition(() => { apply(); syncControls(); });
    vt.ready.then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 680, easing: 'cubic-bezier(.45,0,.15,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  }
  const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  const savedTheme = store.get('theme'), savedPalette = store.get('palette');
  if (savedTheme === 'light' || savedTheme === 'dark') root.dataset.theme = savedTheme;
  if (PALETTES[savedPalette]) root.dataset.palette = savedPalette;
  syncControls();
  scheme.addEventListener('change', syncControls);

  $('#t-mode').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    reveal(...centre($('#t-mode .knob')), () => { root.dataset.theme = next; });
    store.set('theme', next);
  });
  $$('#t-pal button').forEach(b => b.addEventListener('click', () => {
    if ((root.dataset.palette || 'accent') === b.dataset.p) return;
    reveal(...centre(b), () => { root.dataset.palette = b.dataset.p; });
    store.set('palette', b.dataset.p);
  }));

  /* ---------- 01 签名：按书写顺序一笔一笔写出来 ---------- */
  const sig = $('#sig');
  sig.innerHTML = HAND.strokes.map(s => `<path d="${s.d}" data-len="${s.len}"/>`).join('');
  const strokes = $$('path', sig);
  let writing = [];
  function write(delay = 0) {
    writing.forEach(a => a.cancel()); writing = [];
    if (reduce) return;
    let t = delay;
    strokes.forEach((p, i) => {
      const L = +p.dataset.len, pad = HAND.sw * 1.3, short = i < 3;
      p.style.strokeDasharray = `${L} ${L + pad * 2}`;
      const dur = short ? 150 + L * .55 : 2300;
      writing.push(p.animate(
        [{ strokeDashoffset: L + pad }, { strokeDashoffset: 0 }],
        { duration: dur, delay: t, easing: short ? 'cubic-bezier(.5,0,.3,1)' : 'cubic-bezier(.45,.03,.3,1)', fill: 'both' }
      ));
      t += dur + (i === 2 ? 170 : 80);
    });
  }
  $('#replay').addEventListener('click', e => {
    write();
    if (!reduce) animate(e.currentTarget.firstElementChild, { rotate: [0, 360], duration: 700, ease: soft });
  });

  /* ---------- 02 03 两只猫 ---------- */
  const SAY = {
    gou: ['哼。', '别摸。', '……', '就一下。', '行吧。'],
    duo: ['喵～', '喵？', '咕噜咕噜', '再摸一下', '嗯喵！']
  };
  let px = null, py = null;
  const cats = $$('.cat').map(tile => {
    const kind = tile.dataset.cat, port = $('.portrait', tile);
    port.innerHTML = `<svg x="-10" y="70" width="190" height="190" viewBox="0 0 200 200" overflow="visible">${cat(kind)}</svg>`;
    const head = $('.head', port), say = $('.say', tile), count = $('.pets i', tile), heart = $('.pets svg', tile);
    const eyes = $$('.eye', port).map(el => ({ el, pupil: $('.pupil', el) }));
    const reach = kind === 'gou' ? [6.5, 2.2] : [4.4, 3.6];
    let pets = +store.get('pet-' + kind) || 0, sayTimer = 0, last = '';
    count.textContent = pets;

    const look = (x, y) => eyes.forEach(o => {
      const r = o.el.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 180);
      o.pupil.style.transform = `translate(${(dx / d * k * reach[0]).toFixed(2)}px, ${(dy / d * k * reach[1]).toFixed(2)}px)`;
    });
    const blink = () => {
      if (!document.hidden) eyes.forEach(o => o.el.animate(
        [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.06)', offset: .45 }, { transform: 'scaleY(1)' }],
        { duration: 200, easing: 'ease-in-out' }));
      setTimeout(blink, 2200 + Math.random() * 4600);
    };
    if (!reduce) setTimeout(blink, 1800 + Math.random() * 2500);

    tile.addEventListener('click', () => {
      count.textContent = ++pets; store.set('pet-' + kind, pets);
      let line; do { line = pick(SAY[kind]); } while (line === last); last = line;
      say.textContent = line;
      if (reduce) { say.style.opacity = 1; clearTimeout(sayTimer); sayTimer = setTimeout(() => { say.style.opacity = 0; }, 1300); return; }
      head.animate(
        [{ transform: 'scale(1,1)' }, { transform: 'scale(1.07,.9)', offset: .22 }, { transform: 'scale(.97,1.05)', offset: .5 }, { transform: 'scale(1.01,.99)', offset: .75 }, { transform: 'scale(1,1)' }],
        { duration: 620, easing: 'cubic-bezier(.3,.6,.3,1)' });
      animate(heart, { scale: [1, 1.5, 1], duration: 520, ease: snappy });
      animate(say, { opacity: [0, 1], scale: [.5, 1], y: [8, 0], duration: 520, ease: snappy });
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => animate(say, { opacity: 0, y: -6, duration: 260, ease: 'outQuad' }), 1300);
    });
    return { look, tile };
  });

  let lookQueued = false;
  addEventListener('pointermove', e => {
    px = e.clientX; py = e.clientY;
    if (lookQueued) return;
    lookQueued = true;
    requestAnimationFrame(() => { lookQueued = false; cats.forEach(c => c.look(px, py)); });
  }, { passive: true });
  // 没有鼠标的时候，猫自己东看看西看看
  if (!reduce) setInterval(() => {
    if (px !== null && matchMedia('(hover: hover)').matches) return;
    const x = Math.random() * innerWidth, y = Math.random() * innerHeight;
    cats.forEach(c => c.look(x, y));
  }, 2600);

  /* ---------- 04 活跃度点阵 ---------- */
  const H = heat(self.ACTIVITY), P = 11, R = 3.9, heatEl = $('#heat'), tip = $('#tip');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = s => { const d = new Date(s + 'T00:00:00Z'); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };
  const W = (H.cols - 1) * P + R * 2, HH = 6 * P + R * 2;
  let dots = '', labels = '', ring = '', lastMonth = -1;
  H.cells.forEach((c, i) => {
    const cx = c.col * P + R, cy = c.row * P + R, pk = c.date === H.peak;
    dots += `<circle class="c l${c.level}${pk ? ' pk' : ''}" cx="${cx}" cy="${cy}" r="${R}" data-i="${i}" style="--d:${520 + c.col * 13 + c.row * 9}"/>`;
    if (pk) ring = `<circle class="ring" cx="${cx}" cy="${cy}" r="${R}"/>`;
    const m = +c.date.slice(5, 7) - 1;
    if (c.row === 0 && m !== lastMonth) { if (lastMonth !== -1 || +c.date.slice(8) <= 7) labels += `<text x="${cx - R}" y="${HH + 15}">${MONTHS[m]}</text>`; lastMonth = m; }
  });
  heatEl.setAttribute('viewBox', `0 0 ${W} ${HH + 18}`);
  heatEl.innerHTML = ring + dots + labels;
  $('#peak').textContent = `Peak ${H.max} · ${fmt(H.peak)}`;
  $('#active').textContent = count(H.active, 'active day');

  let hot = null;
  const cool = () => { if (hot) hot.classList.remove('on'); hot = null; tip.classList.remove('on'); };
  const warm = e => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || !el.classList.contains('c')) { cool(); return; }
    if (el === hot) return;
    if (hot) hot.classList.remove('on');
    hot = el; el.classList.add('on');
    const c = H.cells[+el.dataset.i], r = el.getBoundingClientRect(), w = heatEl.parentNode.getBoundingClientRect();
    tip.textContent = `${fmt(c.date)} · ${c.n}`;
    const half = tip.offsetWidth / 2 + 2;
    tip.style.left = Math.max(half, Math.min(w.width - half, r.left + r.width / 2 - w.left)) + 'px';
    tip.style.top = (r.top - w.top) + 'px';
    tip.classList.add('on');
  };
  heatEl.addEventListener('pointermove', warm);
  heatEl.addEventListener('pointerdown', warm);
  heatEl.addEventListener('pointerleave', cool);

  const countEl = $('#count');
  function countUp(delay) {
    if (reduce) { countEl.textContent = H.total; return; }
    const o = { v: 0 };
    // 数字滚动时用等宽数字免得左右抖，停下后换回正常字宽
    root.classList.add('counting');
    animate(o, { v: H.total, duration: 1600, delay, ease: 'outExpo', onUpdate: () => { countEl.textContent = Math.round(o.v); }, onComplete: () => root.classList.remove('counting') });
  }

  /* ---------- 08 09 10 节奏：星期分布、近 30 天、最长连续 ---------- */
  const RY = rhythm(H), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 每张图一个提示框；数值同时写进一张给读屏用的表格，不依赖悬停
  function tipFor(wrap) {
    const t = document.createElement('div');
    t.className = 'tip mono'; t.setAttribute('aria-hidden', 'true');
    return {
      el: t,
      show(x, y, text) {
        if (!t.isConnected) wrap.appendChild(t);
        t.textContent = text;
        const half = t.offsetWidth / 2 + 2;
        t.style.left = clamp(x, half, wrap.clientWidth - half) + 'px'; t.style.top = y + 'px';
        t.classList.add('on'); wrap.classList.add('hot');
      },
      hide() { t.classList.remove('on'); wrap.classList.remove('hot'); }
    };
  }
  function table(wrap, caption, head, rows) {
    const tb = document.createElement('table'); tb.className = 'sr';
    tb.createCaption().textContent = caption;
    const hr = tb.createTHead().insertRow(); head.forEach(h => { const th = document.createElement('th'); th.textContent = h; hr.appendChild(th); });
    const body = tb.createTBody(); rows.forEach(r => { const tr = body.insertRow(); r.forEach(v => { tr.insertCell().textContent = v; }); });
    wrap.parentNode.appendChild(tb);
  }
  const svgIn = (wrap, w, h, inner) => {
    let el = wrap.querySelector('svg');
    if (!el) { el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.setAttribute('aria-hidden', 'true'); wrap.prepend(el); }
    el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.setAttribute('height', h); el.innerHTML = inner;
    return el;
  };

  // 一周里哪天最活跃：只有最高的那天用强调色，其余退成灰
  const weekEl = $('#week'), weekTip = tipFor(weekEl);
  $('#week-top').textContent = RY.top.name;
  $('#week-sub').textContent = count(RY.top.n, 'contribution');
  table(weekEl, 'Contributions by weekday, last 12 months', ['Day', 'Contributions', 'Active days'], RY.week.map(d => [d.name, d.n, d.active]));
  let weekGeo = null;
  function drawWeek() {
    const w = weekEl.clientWidth, h = 98, base = 78, top = 16, slot = w / 7, bw = Math.min(18, slot * .5), max = RY.top.n || 1;
    let s = `<line class="axis" x1="0" x2="${w}" y1="${base + .5}" y2="${base + .5}"/>`;
    const tops = RY.week.map((d, i) => {
      const bh = d.n ? Math.max(3, (base - top) * d.n / max) : 0, x = slot * i + (slot - bw) / 2, y = base - bh, r = Math.min(4, bh / 2), on = d === RY.top;
      if (bh) s += `<path class="bar${on ? ' top' : ''}" style="--d:${760 + i * 60}" d="M${x.toFixed(1)} ${base}V${(y + r).toFixed(1)}a${r} ${r} 0 0 1 ${r}-${r}h${(bw - 2 * r).toFixed(1)}a${r} ${r} 0 0 1 ${r} ${r}V${base}Z"/>`;
      s += `<text class="${on ? 'on' : ''}" x="${(slot * i + slot / 2).toFixed(1)}" y="${h - 4}" text-anchor="middle">${d.name[0]}</text>`;
      return y;
    });
    svgIn(weekEl, w, h, s);
    weekGeo = { slot, tops };
  }
  const weekHover = e => {
    const r = weekEl.getBoundingClientRect(), i = clamp(Math.floor((e.clientX - r.left) / weekGeo.slot), 0, 6), d = RY.week[i];
    $$('.bar', weekEl).forEach(b => b.classList.remove('on'));
    const bars = $$('path', weekEl), bar = bars[RY.week.slice(0, i + 1).filter(k => k.n).length - 1];
    if (d.n && bar) bar.classList.add('on');
    weekTip.show(weekGeo.slot * i + weekGeo.slot / 2, weekGeo.tops[i], `${d.name.slice(0, 3)} · ${d.n}`);
  };
  weekEl.addEventListener('pointermove', weekHover); weekEl.addEventListener('pointerdown', weekHover);
  weekEl.addEventListener('pointerleave', () => weekTip.hide());

  // 最近 30 天：一条线，最高点用强调色标出来，悬停时竖线对准最近的一天
  const trendEl = $('#trend'), trendTip = tipFor(trendEl);
  $('#trend-total').textContent = RY.recentTotal;
  $('#trend-unit').textContent = RY.recentTotal === 1 ? 'contribution' : 'contributions';
  $('#trend-prev').textContent = `Previous 30 · ${RY.beforeTotal}`;
  table(trendEl, 'Contributions per day, last 30 days', ['Date', 'Contributions'], RY.recent.map(c => [fmt(c.date), c.n]));
  let trendGeo = null;
  function drawTrend() {
    const w = trendEl.clientWidth, h = 112, base = 90, top = 12, pad = 7, n = RY.recent.length;
    const max = Math.max(1, ...RY.recent.map(c => c.n)), pk = RY.recent.findIndex(c => c.n === max);
    const pts = RY.recent.map((c, i) => [pad + (w - pad * 2) * i / (n - 1), base - (base - top) * c.n / max]);
    const d = curve(pts), a = pts[0], z = pts[n - 1], p = pts[pk];
    let s = `<line class="axis" x1="0" x2="${w}" y1="${base + .5}" y2="${base + .5}"/>`
      + `<path class="area" d="${d}L${z[0].toFixed(1)} ${base}L${a[0].toFixed(1)} ${base}Z"/><path class="ln" pathLength="1" d="${d}"/>`
      + `<g class="cross"><line y1="${top - 6}" y2="${base}"/><circle class="dot" r="4.5"/></g>`
      + `<circle class="dot pk" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5"/><circle class="dot" cx="${z[0].toFixed(1)}" cy="${z[1].toFixed(1)}" r="4.5"/>`
      + `<text x="0" y="${h - 4}">${fmt(RY.recent[0].date)}</text><text x="${w}" y="${h - 4}" text-anchor="end">${fmt(RY.recent[n - 1].date)}</text>`;
    if (p[0] > 78 && p[0] < w - 78) s += `<text class="on" x="${p[0].toFixed(1)}" y="${h - 4}" text-anchor="middle">${fmt(RY.recent[pk].date)} · ${max}</text>`;
    svgIn(trendEl, w, h, s);
    trendGeo = { pts, top };
  }
  const trendHover = e => {
    const r = trendEl.getBoundingClientRect(), x = e.clientX - r.left, g = trendGeo;
    let i = 0; g.pts.forEach((q, k) => { if (Math.abs(q[0] - x) < Math.abs(g.pts[i][0] - x)) i = k; });
    const q = g.pts[i], cross = $('.cross', trendEl);
    cross.firstChild.setAttribute('x1', q[0]); cross.firstChild.setAttribute('x2', q[0]);
    cross.lastChild.setAttribute('cx', q[0]); cross.lastChild.setAttribute('cy', q[1]);
    trendTip.show(q[0], q[1] - 4, `${fmt(RY.recent[i].date)} · ${RY.recent[i].n}`);
  };
  trendEl.addEventListener('pointermove', trendHover); trendEl.addEventListener('pointerdown', trendHover);
  trendEl.addEventListener('pointerleave', () => trendTip.hide());

  // 最长连续：每天一个点，深浅和上面的点阵同一套
  const streakEl = $('#streak'), streakTip = tipFor(streakEl), SK = RY.streak;
  $('#streak-len').innerHTML = `${SK.length}<i>${SK.length === 1 ? 'day' : 'days'}</i>`;
  $('#streak-range').textContent = SK.length ? `${fmt(SK[0].date)} – ${fmt(SK[SK.length - 1].date)}` : '';
  table(streakEl, 'Longest streak, day by day', ['Date', 'Contributions'], SK.map(c => [fmt(c.date), c.n]));
  let streakGeo = null;
  function drawStreak() {
    const w = streakEl.clientWidth, h = 50, n = SK.length;
    const pitch = n > 1 ? Math.min(24, (w - 14) / (n - 1)) : 0, r = clamp(pitch * .4 || 7, 2, 7), cy = r + 4;
    let s = n > 1 ? `<line class="chain" style="--d:900" x1="${r}" x2="${(r + pitch * (n - 1)).toFixed(1)}" y1="${cy}" y2="${cy}"/>` : '';
    SK.forEach((c, i) => {
      const cx = (r + pitch * i).toFixed(1);
      s += `<circle class="sd ${c.date === H.peak ? 'pk' : 'l' + c.level}" style="--d:${900 + i * 70}" cx="${cx}" cy="${cy}" r="${r}"/>`;
      if (pitch >= 15) s += `<text x="${cx}" y="${h - 4}" text-anchor="middle">${+c.date.slice(8)}</text>`;
    });
    svgIn(streakEl, w, h, s);
    streakGeo = { pitch, r, cy };
  }
  const streakHover = e => {
    const g = streakGeo, x = e.clientX - streakEl.getBoundingClientRect().left;
    const i = clamp(Math.round((x - g.r) / (g.pitch || 1)), 0, SK.length - 1), dots = $$('.sd', streakEl);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    streakTip.show(g.r + g.pitch * i, g.cy - g.r, `${fmt(SK[i].date)} · ${SK[i].n}`);
  };
  streakEl.addEventListener('pointermove', streakHover); streakEl.addEventListener('pointerdown', streakHover);
  streakEl.addEventListener('pointerleave', () => { streakTip.hide(); $$('.sd', streakEl).forEach(d => d.classList.remove('on')); });

  const drawCharts = () => { drawWeek(); drawTrend(); if (SK.length) drawStreak(); };
  let chartW = 0;
  new ResizeObserver(() => {
    const w = weekEl.clientWidth + trendEl.clientWidth;
    if (w !== chartW) { chartW = w; drawCharts(); }
  }).observe($('#bento'));

  /* ---------- 卡片：细边高光跟着指针，按下时轻轻一沉 ---------- */
  const tiles = $$('.tile');
  tiles.forEach(t => {
    t.addEventListener('pointermove', e => {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    if (reduce || !t.matches('button, a')) return;
    t.addEventListener('pointerdown', () => animate(t, { scale: .972, duration: 160, ease: 'outQuad' }));
    const up = () => animate(t, { scale: 1, duration: 620, ease: soft });
    t.addEventListener('pointerup', up); t.addEventListener('pointerleave', up); t.addEventListener('pointercancel', up);
  });

  /* ---------- 入场 ---------- */
  root.classList.add('ready');
  if (reduce) { countEl.textContent = H.total; return; }
  // 新三张图的入场只放一次，之后窗口改变大小重画时不再重播
  root.classList.add('intro');
  setTimeout(() => root.classList.remove('intro'), 3600);
  animate(tiles, { opacity: [0, 1], y: [22, 0], scale: [.965, 1], delay: stagger(65), duration: 900, ease: soft });
  write(380);
  countUp(520);
})();
