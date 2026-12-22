// 导出 GitHub 主页用的两张动图卡片：assets/hugh-light.svg 和 assets/hugh-dark.svg。
// README 里不能跑脚本，所以动效全部写成 SVG 里的 CSS 动画；字体裁到只剩用到的字，直接嵌进文件。
// 用法：node tools/build.cjs
const fs = require('fs'), path = require('path');
globalThis.self = globalThis;
require('../docs/art.js');
require('../docs/activity.js');
const { HAND, cat, heat, rhythm, curve } = self.Art;
const H = heat(self.ACTIVITY), RY = rhythm(H);
const font = f => fs.readFileSync(path.join(__dirname, 'fonts', f)).toString('base64');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = s => { const d = new Date(s + 'T00:00:00Z'); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };

const THEMES = {
  light: { tile: '#f4f5f7', line: 'rgba(17,19,21,.06)', ink: '#111315', ink2: '#5b6169', ink3: '#9097a0', duo: '#1f2226', bar: '#aeb4bc', h: ['#e2e4e8', '#bfc4cb', '#878e98', '#43484f', '#111315'] },
  dark: { tile: '#161b22', line: 'rgba(240,246,252,.08)', ink: '#f2f3f5', ink2: '#a3a9b2', ink3: '#6c737d', duo: '#262b33', bar: '#4b525b', h: ['#252b33', '#3f464f', '#6a727c', '#a9afb8', '#f2f3f5'] }
};
const ORANGE = '#ff6a13', CHARCOAL = '#1f2226';
const W = 846, HT = 674, R = 22;
const A = { x: 0, y: 0, w: 400, h: 270 }, B = { x: 410, y: 0, w: 213, h: 270 }, C = { x: 633, y: 0, w: 213, h: 270 };
const D = { x: 0, y: 280, w: 623, h: 200 }, E = { x: 633, y: 280, w: 213, h: 200 };
const F = { x: 0, y: 490, w: 213, h: 184 }, G = { x: 223, y: 490, w: 400, h: 184 }, K = { x: 633, y: 490, w: 213, h: 184 };
const rect = (t, extra = '') => `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="${R}" ${extra}/>`;
const pct = (t, total) => (t / total * 100).toFixed(2) + '%';
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function signature() {
  // 一遍 14 秒：写完停住，快结束时淡出，再从头写
  const T = 14, pad = HAND.sw * 1.3, times = [[.45, .75], [.83, 1.13], [1.21, 1.45], [1.62, 4.0]];
  let css = '', paths = '';
  HAND.strokes.forEach((s, i) => {
    const off = (s.len + pad).toFixed(1), [a, b] = times[i];
    css += `@keyframes w${i}{0%,${pct(a, T)}{stroke-dashoffset:${off};animation-timing-function:cubic-bezier(.45,.03,.3,1)}${pct(b, T)},92%{stroke-dashoffset:0}92.01%,100%{stroke-dashoffset:${off}}}.w${i}{stroke-dasharray:${s.len} ${(s.len + pad * 2).toFixed(1)};animation:w${i} ${T}s linear infinite}`;
    paths += `<path class="w${i}" d="${s.d}"/>`;
  });
  css += `@keyframes wf{0%,88%{opacity:1}91%,93%{opacity:0}93.5%,100%{opacity:1}}.sig{animation:wf ${T}s linear infinite}`;
  return { css, svg: `<g class="sig" transform="translate(${A.x + 20} ${A.y + 50}) scale(.3)" fill="none" stroke-width="${HAND.sw}" stroke-linecap="round" stroke-linejoin="round">${paths}</g>` };
}

function portrait(kind, t) {
  return `<g clip-path="url(#k${kind})"><svg x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" viewBox="0 0 204 280" preserveAspectRatio="xMinYMax slice"><svg x="-10" y="70" width="190" height="190" viewBox="0 0 200 200" overflow="visible">${cat(kind)}</svg></svg></g>`;
}

function activity(th) {
  const P = 10.8, r = 3.8, x0 = D.x + 26, y0 = D.y + 95;
  let cols = '', labels = '', ring = '', last = -1;
  for (let c = 0; c < H.cols; c++) {
    let dots = '';
    H.cells.filter(k => k.col === c).forEach(k => {
      const cx = (x0 + c * P + r).toFixed(1), cy = (y0 + k.row * P + r).toFixed(1), pk = k.date === H.peak;
      dots += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${pk ? ORANGE : th.h[k.level]}"/>`;
      if (pk) ring = `<circle class="ring" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ORANGE}" stroke-width="1.2"/>`;
      const m = +k.date.slice(5, 7) - 1;
      if (k.row === 0 && m !== last) { if (last !== -1 || +k.date.slice(8) <= 7) labels += `<text x="${(x0 + c * P).toFixed(1)}" y="${y0 + 6 * P + r * 2 + 16}">${MONTHS[m]}</text>`; last = m; }
    });
    cols += `<g class="col" style="animation-delay:${(.7 + c * .016).toFixed(3)}s"><g class="sweep" style="animation-delay:${(4 + c * .04).toFixed(2)}s">${dots}</g></g>`;
  }
  // 数字像里程表一样滚到位
  const size = 50, slot = 29, lh = 60, base = D.y + 80, digits = String(H.total).split('');
  let odo = '', css = '', rest = '';
  digits.forEach((d, i) => {
    const x = D.x + 24 + slot * i + slot / 2;
    let stack = '';
    for (let n = 0; n <= +d; n++) stack += `<text x="${x}" y="${base + n * lh}">${n}</text>`;
    rest += `.r${i}{transform:translateY(${-d * lh}px)}`;
    css += `@keyframes r${i}{from{transform:translateY(0)}}.r${i}{animation:r${i} ${1.3 + i * .25}s cubic-bezier(.2,.9,.2,1) ${.5 + i * .08}s both}`;
    odo += `<g class="r${i}">${stack}</g>`;
  });
  const numEnd = D.x + 24 + slot * digits.length;
  const peak = `PEAK ${H.max} · ${day(H.peak).toUpperCase()}`, cw = .6 * 10.5 + .07 * 10.5, right = D.x + D.w - 26;
  return {
    css, rest,
    svg: `<text class="cap" x="${D.x + 26}" y="${D.y + 30}">CONTRIBUTIONS · LAST 12 MONTHS</text>
<circle cx="${(right - peak.length * cw - 8).toFixed(1)}" cy="${D.y + 26.4}" r="3.4" fill="${ORANGE}"/><text class="cap" x="${right}" y="${D.y + 30}" text-anchor="end">${peak}</text>
<g clip-path="url(#knum)" class="num" text-anchor="middle">${odo}</g>
<text class="sub" x="${numEnd + 10}" y="${base}">${count(H.active, 'active day')}</text>
${ring}${cols}<g class="mon">${labels}</g>`
  };
}

// 第三排：一周里哪天最活跃、最近 30 天、最长连续天数
function week(th) {
  const x0 = F.x + 22, w = F.w - 44, base = F.y + 148, top = F.y + 104, slot = w / 7, bw = 12, max = RY.top.n || 1;
  let s = `<text class="cap" x="${x0}" y="${F.y + 30}">BUSIEST DAY</text><text class="fig" x="${x0}" y="${F.y + 66}" fill="${th.ink}">${RY.top.name}</text><text class="sub" x="${x0}" y="${F.y + 84}">${count(RY.top.n, 'contribution')}</text>
<line x1="${x0}" x2="${x0 + w}" y1="${base + .5}" y2="${base + .5}" stroke="${th.h[0]}"/>`;
  RY.week.forEach((d, i) => {
    const bh = d.n ? Math.max(3, (base - top) * d.n / max) : 0, x = x0 + slot * i + (slot - bw) / 2, y = base - bh, r = Math.min(4, bh / 2), on = d === RY.top;
    if (bh) s += `<path class="bar" style="animation-delay:${(.8 + i * .06).toFixed(2)}s" fill="${on ? ORANGE : th.bar}" d="M${x.toFixed(1)} ${base}V${(y + r).toFixed(1)}a${r} ${r} 0 0 1 ${r}-${r}h${(bw - 2 * r).toFixed(1)}a${r} ${r} 0 0 1 ${r} ${r}V${base}Z"/>`;
    s += `<text class="tick" x="${(x0 + slot * i + slot / 2).toFixed(1)}" y="${F.y + 166}" text-anchor="middle" fill="${on ? th.ink : th.ink3}">${d.name[0]}</text>`;
  });
  return s;
}

function trend(th) {
  const x0 = G.x + 26, x1 = G.x + G.w - 26, base = G.y + 148, top = G.y + 96, n = RY.recent.length;
  const max = Math.max(1, ...RY.recent.map(c => c.n)), pk = RY.recent.findIndex(c => c.n === max);
  const pts = RY.recent.map((c, i) => [x0 + (x1 - x0) * i / (n - 1), base - (base - top) * c.n / max]);
  const d = curve(pts), a = pts[0], z = pts[n - 1], p = pts[pk];
  const dot = (q, fill) => `<circle class="pop" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="4.5" fill="${fill}" stroke="${th.tile}" stroke-width="2"/>`;
  return `<text class="cap" x="${G.x + 22}" y="${G.y + 30}">LAST 30 DAYS</text><text class="cap" x="${G.x + G.w - 22}" y="${G.y + 30}" text-anchor="end">PREVIOUS 30 · ${RY.beforeTotal}</text>
<text x="${G.x + 22}" y="${G.y + 66}"><tspan class="fig" fill="${th.ink}">${RY.recentTotal}</tspan><tspan class="sub" dx="9">${RY.recentTotal === 1 ? 'contribution' : 'contributions'}</tspan></text>
<line x1="${G.x + 22}" x2="${G.x + G.w - 22}" y1="${base + .5}" y2="${base + .5}" stroke="${th.h[0]}"/>
<path class="area" d="${d}L${z[0].toFixed(1)} ${base}L${a[0].toFixed(1)} ${base}Z" fill="${th.ink}" fill-opacity=".08"/><path class="ln" pathLength="1" d="${d}" fill="none" stroke="${th.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<circle class="ring2" cx="${z[0].toFixed(1)}" cy="${z[1].toFixed(1)}" r="4.5" fill="none" stroke="${th.ink}" stroke-width="1.2"/>
${dot(p, ORANGE)}${dot(z, th.ink)}
<text class="tick" x="${G.x + 22}" y="${G.y + 166}" fill="${th.ink3}">${day(RY.recent[0].date)}</text><text class="tick" x="${G.x + G.w - 22}" y="${G.y + 166}" text-anchor="end" fill="${th.ink3}">${day(RY.recent[n - 1].date)}</text>${p[0] > x0 + 70 && p[0] < x1 - 70 ? `<text class="tick" x="${p[0].toFixed(1)}" y="${G.y + 166}" text-anchor="middle" fill="${th.ink}">${day(RY.recent[pk].date)} · ${max}</text>` : ''}`;
}

function streak(th) {
  const sk = RY.streak, n = sk.length, x0 = K.x + 22, w = K.w - 44;
  const pitch = n > 1 ? Math.min(20, (w - 12) / (n - 1)) : 0, r = Math.max(2, Math.min(6, pitch * .4 || 6)), cy = K.y + 130;
  let s = `<text class="cap" x="${x0}" y="${K.y + 30}">LONGEST STREAK</text><text x="${x0}" y="${K.y + 66}"><tspan class="fig" fill="${th.ink}">${n}</tspan><tspan class="unit" dx="5" fill="${th.ink2}">${n === 1 ? 'day' : 'days'}</tspan></text>`;
  if (!n) return s;
  s += `<text class="sub" x="${x0}" y="${K.y + 84}">${day(sk[0].date)} – ${day(sk[n - 1].date)}</text>`;
  if (n > 1) s += `<line x1="${x0 + r}" x2="${(x0 + r + pitch * (n - 1)).toFixed(1)}" y1="${cy}" y2="${cy}" stroke="${th.h[1]}" stroke-width="1.5"/>`;
  sk.forEach((c, i) => {
    const cx = (x0 + r + pitch * i).toFixed(1);
    s += `<circle class="sd" style="animation-delay:${(1 + i * .07).toFixed(2)}s,${(4.5 + i * .11).toFixed(2)}s" cx="${cx}" cy="${cy}" r="${r}" fill="${c.date === H.peak ? ORANGE : th.h[c.level]}"/>`;
    if (pitch >= 14) s += `<text class="tick" x="${cx}" y="${K.y + 156}" text-anchor="middle" fill="${th.ink3}">${+c.date.slice(8)}</text>`;
  });
  return s;
}

function build(name) {
  const th = THEMES[name], sig = signature(), act = activity(th);
  const tiles = [
    [A, th.tile, `<text class="mono" x="${A.x + 26}" y="${A.y + 37}" fill="${th.ink2}">@ardorG-ai</text>
<g stroke="${th.ink}">${sig.svg}</g>
<text class="lede" x="${A.x + 26}" y="${A.y + 244}" fill="${th.ink}" fill-opacity=".78">万物无过去<tspan dx="13">万物无未来</tspan></text>`],
    [B, ORANGE, `${portrait('gou', B)}<text class="mono tag" x="${B.x + 22}" y="${B.y + 37}" fill="${CHARCOAL}">GOUGOU</text>`],
    [C, th.duo, `${portrait('duo', C)}<text class="mono tag" x="${C.x + 22}" y="${C.y + 37}" fill="#f2f3f5">DUODUO</text>`],
    [D, th.tile, act.svg],
    [E, th.tile, `<text class="cap" x="${E.x + 22}" y="${E.y + 30}">INTERACTIVE</text>
<text class="head2" x="${E.x + 22}" y="${E.y + 150}" fill="${th.ink}">Come pet</text><text class="head2" x="${E.x + 22}" y="${E.y + 174}" fill="${th.ink}">the cats</text>
<circle cx="${E.x + E.w - 43}" cy="${E.y + E.h - 43}" r="21" fill="${ORANGE}"/>
<g clip-path="url(#karrow)"><path class="fly" d="M${E.x + E.w - 49} ${E.y + E.h - 37}l12-12m-10.2 0h10.2v10.2" fill="none" stroke="${CHARCOAL}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`],
    [F, th.tile, week(th)],
    [G, th.tile, trend(th)],
    [K, th.tile, streak(th)]
  ];
  const body = tiles.map(([t, fill, inner], i) =>
    `<g class="tile" style="animation-delay:${(i * .07).toFixed(2)}s">${rect(t, `fill="${fill}"`)}${inner}${rect({ x: t.x + .5, y: t.y + .5, w: t.w - 1, h: t.h - 1 }, `fill="none" stroke="${th.line}"`)}</g>`).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${HT}" width="${W}" height="${HT}" role="img" aria-label="Hugh, @ardorG-ai. 万物无过去，万物无未来。Two cats, GOUGOU and DUODUO. ${count(H.total, 'contribution')} in the last 12 months.">
<title>Hugh · @ardorG-ai</title>
<defs>
<clipPath id="kgou">${rect(B)}</clipPath><clipPath id="kduo">${rect(C)}</clipPath>
<clipPath id="knum"><rect x="${D.x + 16}" y="${D.y + 40}" width="130" height="46"/></clipPath>
<clipPath id="karrow"><circle cx="${E.x + E.w - 43}" cy="${E.y + E.h - 43}" r="21"/></clipPath>
<style>
@font-face{font-family:S;font-weight:400 700;src:url(data:font/woff2;base64,${font('is-min.woff2')}) format("woff2")}
@font-face{font-family:M;src:url(data:font/woff2;base64,${font('gm-min.woff2')}) format("woff2")}
@font-face{font-family:Z;font-weight:500;src:url(data:font/woff2;base64,${font('sc-min.woff2')}) format("woff2")}
text{font-family:S,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
.mono,.cap,.sub,.tick,.mon text{font-family:M,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:500}
.tick{font-size:8.4px;letter-spacing:.04em}
.fig{font-size:26px;font-weight:600;letter-spacing:-.02em}.unit{font-size:14px;font-weight:500}
.ring2{opacity:0}
.mono{font-size:12px}.tag{letter-spacing:.08em}
.cap{font-size:10.5px;letter-spacing:.07em;fill:${th.ink2}}
.sub{font-size:11.5px;fill:${th.ink2}}
.mon text{font-size:8.4px;letter-spacing:.04em;fill:${th.ink3}}
.lede{font-family:Z,"Songti SC","Noto Serif SC","Source Han Serif SC",STSong,SimSun,serif;font-size:15.5px;font-weight:500;letter-spacing:.18em}
.num text{font-size:50px;font-weight:600;fill:${th.ink}}
.head2{font-size:21px;font-weight:600;letter-spacing:-.01em}
.cat-duo .head{rotate:6deg}
.ring{opacity:0}
${act.rest}
@media (prefers-reduced-motion:no-preference){
${act.css}
.tile{transform-box:fill-box;transform-origin:50% 50%;animation:rise .9s cubic-bezier(.2,.9,.25,1) both}
@keyframes rise{from{opacity:0;transform:translateY(16px) scale(.965)}}
${sig.css}
.eye{animation:blink 5.4s infinite}.cat-duo .eye{animation-duration:4.3s;animation-delay:1.1s}
@keyframes blink{0%,95%,100%{transform:scaleY(1)}97.5%{transform:scaleY(.06)}}
.cat-gou .pupil{animation:glance 11s cubic-bezier(.3,.8,.3,1) infinite}
@keyframes glance{0%,18%,52%,70%,100%{transform:translateX(0)}22%,46%{transform:translateX(-6px)}74%,90%{transform:translateX(6px)}}
.cat-gou .ear-r{animation:twitch 7.3s infinite}
@keyframes twitch{0%,86%,100%{rotate:0deg}88%{rotate:10deg}90%{rotate:-3deg}92%{rotate:7deg}95%{rotate:0deg}}
.cat-duo .head{animation:tilt 9s cubic-bezier(.4,1.5,.5,1) infinite}
@keyframes tilt{0%,38%,100%{rotate:6deg}44%,82%{rotate:-5deg}88%{rotate:6deg}}
.cat-duo .pupil{animation:peek 9s cubic-bezier(.3,.8,.3,1) infinite}
@keyframes peek{0%,38%,100%{transform:translate(0,0)}44%,82%{transform:translate(-3.6px,1px)}88%{transform:translate(0,0)}}
.col{animation:colin .7s cubic-bezier(.2,.9,.25,1) both}
@keyframes colin{from{opacity:0;transform:translateY(8px)}}
.sweep{animation:sweep 9s linear infinite}
@keyframes sweep{0%,5%,100%{opacity:1}2.5%{opacity:.35}}
.ring{transform-box:fill-box;transform-origin:50% 50%;animation:ring 2.6s cubic-bezier(.2,.8,.2,1) 2s infinite}
@keyframes ring{0%{transform:scale(1);opacity:.9}70%,100%{transform:scale(3.2);opacity:0}}
.bar{transform-box:fill-box;transform-origin:50% 100%;animation:grow .9s cubic-bezier(.3,1.4,.5,1) both}
@keyframes grow{from{transform:scaleY(0)}}
.ln{stroke-dasharray:1;animation:draw 1.6s cubic-bezier(.5,0,.2,1) 1.1s both}
@keyframes draw{from{stroke-dashoffset:1;opacity:0}4%{opacity:1}to{stroke-dashoffset:0}}
.area{animation:fade .9s 2.3s both}
@keyframes fade{from{opacity:0}}
.pop,.sd{transform-box:fill-box;transform-origin:50% 50%}
.pop{animation:pop .5s cubic-bezier(.3,1.5,.5,1) 2.6s both}
@keyframes pop{from{transform:scale(0);opacity:0}}
.sd{animation:pop .5s cubic-bezier(.3,1.5,.5,1) both,hop 6s cubic-bezier(.3,.8,.3,1) infinite}
@keyframes hop{0%,9%,100%{transform:scale(1)}4%{transform:scale(1.3)}}
.ring2{transform-box:fill-box;transform-origin:50% 50%;animation:ring 2.6s cubic-bezier(.2,.8,.2,1) 3.4s infinite}
.fly{animation:fly 5s cubic-bezier(.2,.8,.2,1) 3s infinite}
@keyframes fly{0%,100%{transform:none}9%{transform:translate(24px,-24px)}9.01%{transform:translate(-24px,24px)}20%{transform:none}}
}
</style>
</defs>
${body}
</svg>
`;
}

const out = path.join(__dirname, '..', 'assets');
fs.mkdirSync(out, { recursive: true });
for (const name of Object.keys(THEMES)) {
  const svg = build(name);
  fs.writeFileSync(path.join(out, `hugh-${name}.svg`), svg);
  console.log(`hugh-${name}.svg`, (svg.length / 1024).toFixed(1) + ' KB');
}
