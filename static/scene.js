/* All the artwork, drawn as SVG: the Western Ghats scene, the hornbill mentor,
   the trail map and the bamboo skill gauges. Colours come from style.css. */
const art = (() => {
  /* A smooth hill line across the scene. The same seed always gives the same hill. */
  function ridge(base, height, seed, step = 100) {
    const pts = [];
    for (let x = -step; x <= 1600 + step; x += step) {
      const n = Math.sin(x * .0041 + seed) * .55 + Math.sin(x * .0093 + seed * 2.3) * .3 + Math.sin(x * .021 + seed * 4.1) * .15;
      pts.push([x, base - n * height]);
    }
    return pts;
  }
  const smooth = p => p.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = p[i], c = (x - px) / 2;
    return d + `C${(px + c).toFixed(1)} ${py.toFixed(1)} ${(x - c).toFixed(1)} ${y.toFixed(1)} ${x} ${y.toFixed(1)}`;
  }, `M${p[0][0]} ${p[0][1].toFixed(1)}`);
  const hill = (pts, fill) => `<path d="${smooth(pts)}V920H-120Z" fill="${fill}"/>`;

  /* Tree tops along a hill: overlapping round crowns. */
  function forest(pts, fill, size, seed) {
    let out = '';
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) {
      const t = k / 4, [x1, y1] = pts[i], [x2, y2] = pts[i + 1], r = size * (.7 + .5 * Math.abs(Math.sin(seed + i * 7.3 + k * 3.1)));
      const s = t * t * (3 - 2 * t);
      out += `<circle cx="${(x1 + (x2 - x1) * t).toFixed(0)}" cy="${(y1 + (y2 - y1) * s + r * .25).toFixed(0)}" r="${r.toFixed(0)}"/>`;
    }
    return `<g fill="${fill}">${out}</g>`;
  }

  /* An areca palm, common in the Ghats. */
  function palm(x, y, h, fill, lean = 0) {
    const top = [x + lean, y - h], f = h * .3;
    const fronds = [-172, -150, -122, -92, -60, -32, -8].map(a => {
      const r = a * Math.PI / 180, ex = top[0] + Math.cos(r) * f, ey = top[1] + Math.sin(r) * f * .75 + f * .32;
      const mx = top[0] + Math.cos(r) * f * .55, my = top[1] + Math.sin(r) * f * .95 - f * .08;
      return `<path d="M${top[0]} ${top[1]}Q${mx.toFixed(0)} ${(my - f * .12).toFixed(0)} ${ex.toFixed(0)} ${ey.toFixed(0)}Q${mx.toFixed(0)} ${(my + f * .2).toFixed(0)} ${top[0]} ${top[1] + 4}Z"/>`;
    }).join('');
    return `<g fill="${fill}"><path d="M${x - h * .018} ${y}Q${x + lean * .3} ${y - h * .5} ${top[0] - h * .009} ${top[1]}H${top[0] + h * .009}Q${x + lean * .3 + h * .02} ${y - h * .5} ${x + h * .018} ${y}Z"/>${fronds}</g>`;
  }

  const bird = (x, y, s) => `<path d="M${x} ${y}q${9 * s} ${-9 * s} ${16 * s} 0q${7 * s} ${-9 * s} ${16 * s} 0q${-8 * s} ${-3 * s} ${-16 * s} ${5 * s}q${-8 * s} ${-8 * s} ${-16 * s} ${-5 * s}Z"/>`;

  function scene() {
    const a = ridge(470, 95, 1.2), b = ridge(560, 90, 3.4), c = ridge(650, 70, 5.1), d = ridge(745, 48, .4, 80), e = ridge(830, 26, 2.2, 80);
    const stars = Array.from({length: 60}, (_, i) => `<circle cx="${((Math.sin(i * 12.9898) * 43758.5) % 1 + 1) % 1 * 1600 | 0}" cy="${((Math.sin(i * 78.233) * 12543.1) % 1 + 1) % 1 * 420 | 0}" r="${1 + (i % 3) * .7}"/>`).join('');
    const flies = Array.from({length: 14}, (_, i) => `<circle class="fly" style="animation-delay:${-(i * .7)}s" cx="${(i * 443 + 90) % 1600}" cy="${640 + (i * 97) % 170}" r="4"/>`).join('');
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="var(--sky1)"/><stop offset=".45" stop-color="var(--sky2)"/><stop offset=".72" stop-color="var(--sky3)"/></linearGradient>
    <linearGradient id="fall" x2="0" y2="1"><stop stop-color="var(--foam)"/><stop offset="1" stop-color="var(--foam)" stop-opacity=".25"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <g class="stars" fill="#fff">${stars}</g>
    <circle cx="985" cy="330" r="150" fill="var(--sun)" opacity=".18"/><circle cx="985" cy="330" r="112" fill="var(--sun)" opacity=".3"/><circle cx="985" cy="330" r="76" fill="var(--sun)"/>
    <g class="flock" fill="var(--h4)">${bird(560, 250, 1)}${bird(606, 228, .8)}${bird(640, 262, .7)}</g>
    ${hill(a, 'var(--h1)')}
    <g class="mist" fill="var(--mist)"><ellipse cx="360" cy="560" rx="420" ry="34"/><ellipse cx="1180" cy="540" rx="480" ry="30"/></g>
    ${hill(b, 'var(--h2)')}
    <g transform="translate(700 ${b[8][1] + 3})"><path d="M-17 0C-12 50-22 90-20 170H26C22 90 12 50 17 0Q0 5-17 0Z" fill="url(#fall)"/><path d="M-3 4C0 50-6 90-4 160M7 4C8 50 6 90 11 160" stroke="var(--h2)" stroke-width="3" fill="none" opacity=".45"/></g>
    ${hill(c, 'var(--h3)')}${forest(c, 'var(--h3)', 17, 2)}
    <g class="mist slow" fill="var(--mist)"><ellipse cx="700" cy="725" rx="520" ry="26"/><ellipse cx="1500" cy="712" rx="380" ry="24"/></g>
    ${palm(210, 800, 250, 'var(--h4)', 14)}${palm(290, 800, 190, 'var(--h4)', -10)}${palm(1330, 800, 230, 'var(--h4)', -12)}${palm(1405, 800, 170, 'var(--h4)', 12)}
    ${hill(d, 'var(--h4)')}${forest(d, 'var(--h4)', 24, 5)}
    ${palm(60, 880, 330, 'var(--h5)', 24)}${palm(1530, 880, 300, 'var(--h5)', -20)}
    ${hill(e, 'var(--h5)')}
    <g class="flies" fill="#ffe27a">${flies}</g></svg>`;
  }

  /* The mentor: a great hornbill with spectacles and a college ID card. */
  const head = `<g class="beak-low"><path d="M150 140C104 146 66 164 36 202C80 188 122 178 160 160Z" fill="#e58a0c"/></g>
    <path d="M142 90C90 82 38 116 12 196C52 168 98 152 154 148Z" fill="#ffc533"/><path d="M12 196C40 150 88 122 150 120L154 148C98 152 52 168 12 196Z" fill="#f7a81b"/>
    <path d="M206 82C190 40 112 32 66 70C58 80 66 92 82 91C112 84 160 86 192 104Z" fill="#ffb20f"/><path d="M66 70C112 32 190 40 206 82C170 58 116 54 66 70Z" fill="#ff7d3b"/>
    <path d="M136 98C146 78 186 74 206 100C216 126 200 156 172 162C146 162 128 130 136 98Z" fill="#13262b"/>
    <g class="eye"><circle cx="166" cy="116" r="15" fill="#fff"/><g class="pupil"><circle cx="164" cy="116" r="9" fill="#d23a1c"/><circle cx="163" cy="116" r="4.5" fill="#10181a"/><circle cx="160" cy="112" r="2.2" fill="#fff"/></g><path class="lid" d="M150 100h32v32h-32Z" fill="#13262b"/></g>
    <circle cx="166" cy="116" r="23" fill="#fff" fill-opacity=".12" stroke="#f4fbf8" stroke-width="4.5"/><path d="M189 112L224 104M143 114L132 108" stroke="#f4fbf8" stroke-width="4.5" stroke-linecap="round"/>`;
  const hornbill = `<svg class="hornbill" viewBox="0 0 440 500" role="img" aria-label="Your mentor, a hornbill with spectacles">
    <path d="M440 372C380 392 300 392 220 404C170 410 120 404 84 418C130 432 190 432 240 430C320 426 390 424 440 436Z" fill="var(--bark)"/><path d="M440 372C380 392 300 392 220 404C300 402 380 404 440 392Z" fill="var(--bark2)"/>
    <path d="M118 414c-26-26-44-22-62-16 12 20 34 28 62 16ZM150 428c-8 26-26 34-44 34 2-22 18-34 44-34Z" fill="var(--leaf)"/>
    <g class="body"><path d="M262 348L322 334L386 474Q354 496 320 486Z" fill="#f7f7ee"/><path d="M288 410L352 396L370 436L304 452Z" fill="#13262b"/>
    <path d="M150 212C116 288 148 384 226 396C304 400 342 332 322 264C308 204 256 166 214 162C184 162 160 188 150 212Z" fill="#13262b"/>
    <path d="M186 380C214 402 274 398 296 362C308 386 292 408 250 412C218 414 196 402 186 380Z" fill="#f7f7ee"/>
    <path d="M212 200C268 186 332 236 338 304C340 348 326 380 306 396C262 374 218 318 212 200Z" fill="#23434a"/>
    <path d="M222 262C262 262 306 282 337 312L336 338C302 306 264 290 228 290Z" fill="#f7f7ee"/><path d="M222 262C262 262 306 282 337 312L337 320C304 292 262 274 224 272Z" fill="#ffd257"/>
    <path d="M244 332C272 344 296 362 312 388M262 366C278 374 290 382 300 392" stroke="#13262b" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M206 386v26M238 392v22" stroke="#6b7f7d" stroke-width="12" stroke-linecap="round"/><path d="M192 416h30M224 418h32" stroke="#6b7f7d" stroke-width="10" stroke-linecap="round"/>
    <g class="head"><path d="M140 130C126 190 136 236 160 254C200 268 244 236 246 192C248 142 232 98 202 80Z" fill="#fff0c4"/><path d="M246 192C248 142 232 98 202 80C214 120 220 170 196 224C224 226 244 214 246 192Z" fill="#ffd257"/>
    <path d="M148 226C168 250 214 246 238 214" stroke="#d8432b" stroke-width="9" fill="none"/><path d="M182 244L186 278" stroke="#d8432b" stroke-width="7"/>${head}</g>
    <g class="card"><rect x="160" y="276" width="54" height="66" rx="7" fill="#fff"/><rect x="160" y="276" width="54" height="16" rx="7" fill="#d8432b"/><circle cx="187" cy="308" r="9" fill="#ffb20f"/><path d="M171 326h32M177 334h20" stroke="#8aa3a0" stroke-width="4" stroke-linecap="round"/></g></g></svg>`;
  const face = `<svg class="face" viewBox="0 24 236 190" aria-hidden="true"><path d="M140 130C126 190 128 214 134 230H246C250 170 236 98 202 80Z" fill="#fff0c4"/><path d="M246 230C250 160 236 98 202 80C214 120 226 180 204 230Z" fill="#ffd257"/>${head}</svg>`;

  /* The trail over four semesters. The walker moves on as tasks are ticked. */
  function trail(w, sems, now, done) {
    const small = w < 620, h = small ? 250 : 330, pad = small ? 38 : 90;
    const X = i => pad + (w - 2 * pad) * i / 3, Y = i => h * [.7, .56, .44, .27][i];
    const p = [0, 1, 2, 3].map(i => [X(i), Y(i)]);
    const at = Math.min(3, now + (now < 3 ? done * .86 : 0)), i = Math.min(2, Math.floor(at)), t = at - i, e = t * t * (3 - 2 * t);
    const wx = p[i][0] + (p[i + 1][0] - p[i][0]) * t, wy = p[i][1] + (p[i + 1][1] - p[i][1]) * e;
    const land = (lift, fill) => `<path d="${smooth([[-40, h * .76 - lift], ...p.map(([x, y]) => [x, y + 8 - lift]), [w + 40, h * .2 - lift]])}V${h}H-40Z" fill="${fill}"/>`;
    const line = smooth(p);
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Trail from semester 5 to 8. You are in semester ${now + 5}, with ${Math.round(done * 100)}% of your plan done.">
    <circle cx="${w * .3}" cy="${h * .3}" r="${small ? 26 : 40}" fill="var(--sun)"/>
    ${land(h * .16, 'var(--h1)')}${land(h * .07, 'var(--h2)')}${land(0, 'var(--h4)')}
    <path d="${line}" fill="none" stroke="var(--path)" stroke-width="${small ? 7 : 10}" stroke-linecap="round"/><path d="${line}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 11" stroke-linecap="round"/>
    ${p.map(([x, y], k) => {
      const s = small ? .62 : 1, on = k <= now;
      return `<g transform="translate(${x} ${y})"><g transform="scale(${s})"><path d="M-30 0L0 -46L30 0Z" fill="${on ? 'var(--gold)' : 'var(--tent)'}"/><path d="M0 -46L30 0H10Z" fill="${on ? '#e58a0c' : 'var(--tent2)'}"/><path d="M-9 0L0 -26L9 0Z" fill="var(--h5)"/><path d="M0 -46v-22" stroke="#fff" stroke-width="3"/><path d="M1 -68l20 7l-20 7Z" fill="var(--red)"/></g>
      <text y="${small ? 24 : 30}" text-anchor="middle" class="t1">Sem ${k + 5}</text>${sems[k].map((l, n) => small ? '' : `<text y="${51 + n * 19}" text-anchor="middle" class="t2">${l}</text>`).join('')}</g>`;
    }).join('')}
    ${done > 0 || now === 3 ? '' : ''}<g class="walker" transform="translate(${wx + (at === now ? (small ? 24 : 42) : 0)} ${wy - 4})"><g transform="scale(${small ? .8 : 1.1})"><path d="M-3 -2l5 -14l7 14M2 -16v-16" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="-10" y="-34" width="11" height="17" rx="4" fill="var(--red)"/><circle cx="4" cy="-40" r="7" fill="#fff"/><path d="M4 -28l10 6M14 -30v30" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g></g></svg>`;
  }

  /* A skill as bamboo: five joints, filled up to where the student is now. */
  const bamboo = (now, need) => `<svg viewBox="0 0 70 190" aria-hidden="true">${[0, 1, 2, 3, 4].map(k => {
    const y = 152 - k * 34;
    return `<rect x="24" y="${y}" width="22" height="31" rx="5" fill="${k < now ? 'var(--leaf)' : 'var(--empty)'}"${k >= now && k < need ? ' stroke="var(--leaf)" stroke-width="2" stroke-dasharray="4 4"' : ''}/>${k < now ? `<path d="M29 ${y + 5}v21" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>` : ''}`;
  }).join('')}${now ? `<path d="M46 ${190 - now * 34}q18 -16 22 -2q-10 10 -22 2ZM24 ${198 - now * 34}q-18 -14 -22 0q10 9 22 0Z" fill="var(--leaf2)"/>` : ''}${need ? `<path d="M14 ${184 - need * 34}h42" stroke="var(--red)" stroke-width="4" stroke-linecap="round"/>` : ''}<path d="M4 186h62" stroke="var(--soil)" stroke-width="6" stroke-linecap="round"/></svg>`;

  const I = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const icons = {
    path: I('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
    project: I('<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>'),
    resume: I('<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4"/>'),
    talk: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>'),
    work: I('<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>'),
    book: I('<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>'),
    chat: I('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'), plan: I('<path d="M3 19l6-10 4 6 3-4 5 8zM9 9V3l5 2-5 2"/>'),
    user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>'), key: I('<circle cx="8" cy="14" r="4.5"/><path d="M11.5 11L20 3M16 7l3 3"/>'),
    send: I('<path d="M4 12L20 4l-5 16-4-6z"/>'), stop: I('<rect x="6" y="6" width="12" height="12" rx="2"/>')
  };
  return {scene, hornbill, face, trail, bamboo, icons};
})();
