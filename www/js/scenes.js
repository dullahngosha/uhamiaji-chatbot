/* Michoro ya mbuga za wanyama za Tanzania (SVG yenye mwendo).
   Inatumika kama picha mbadala picha halisi zisipopatikana, na pia inachanganywa nazo.
   Kila mchoro una mawingu yanayosogea, ndege wanaoruka, nyasi zinazopepea na wanyama wanaotembea. */
(function () {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const W = 1920, H = 1080;
  const f = n => n.toFixed(1);

  /* ---- Vipengele vya msingi ---- */
  const sky = (a, b, c, d) => `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset=".8" stop-color="${c}"/><stop offset="1" stop-color="${d || c}"/></linearGradient>`;
  const sunDef = (c1, c2) => `<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c1}"/><stop offset=".35" stop-color="${c2}" stop-opacity=".85"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient>`;
  const sun = (x, y, r, core = '#fffbe8') => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sun)"><animate attributeName="r" values="${r};${r * 1.08};${r}" dur="9s" repeatCount="indefinite"/></circle><circle cx="${x}" cy="${y}" r="${r * .3}" fill="${core}" opacity=".95"/>`;
  const giraffeDef = `<pattern id="gp" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#e8b862"/><path d="M1 1 L7 2 L6 7 L1 6 Z M9 8 L15 9 L14 15 L9 14 Z M10 1 L15 2 L14 6 L10 5 Z M2 9 L7 10 L6 15 L2 14 Z" fill="#8a4b1c"/></pattern>`;
  const zebraDef = `<pattern id="zp" width="13" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><rect width="13" height="10" fill="#f4f1e6"/><rect width="5.5" height="10" fill="#141414"/></pattern>`;

  function cloud(x, y, s, op) {
    return `<g transform="translate(${f(x)},${f(y)}) scale(${f(s)})" fill="#fff" opacity="${op}"><ellipse cx="0" cy="0" rx="120" ry="34"/><ellipse cx="-60" cy="8" rx="80" ry="26"/><ellipse cx="70" cy="6" rx="90" ry="28"/><ellipse cx="10" cy="-22" rx="70" ry="34"/></g>`;
  }
  function clouds(n, y0, y1, op = .85, dur = 180) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, y = y0 + rnd() * (y1 - y0), sc = .6 + rnd() * .9, d = dur * (.7 + rnd() * .6);
      s += `<g>${cloud(0, y, sc, (op * (.6 + rnd() * .4)).toFixed(2))}<animateTransform attributeName="transform" type="translate" from="${f(x - W - 300)} 0" to="${f(x + 300)} 0" dur="${f(d)}s" begin="-${f(rnd() * d)}s" repeatCount="indefinite"/></g>`;
    }
    return s;
  }
  // Kundi la ndege wanaoruka huku wakipiga mabawa
  function flock(y, n, dur, color = '#14261a', begin = 0) {
    let b = '';
    for (let i = 0; i < n; i++) {
      const bx = i * 34 + rnd() * 30, by = (i % 2 ? 1 : -1) * i * 9 + rnd() * 14, k = 9 + rnd() * 7, sp = (0.7 + rnd() * .4).toFixed(2);
      const up = `M${f(bx - k)} ${f(by - k * .5)} Q${f(bx - k / 2)} ${f(by - k * .9)} ${f(bx)} ${f(by)} Q${f(bx + k / 2)} ${f(by - k * .9)} ${f(bx + k)} ${f(by - k * .5)}`;
      const dn = `M${f(bx - k)} ${f(by + k * .4)} Q${f(bx - k / 2)} ${f(by - k * .1)} ${f(bx)} ${f(by)} Q${f(bx + k / 2)} ${f(by - k * .1)} ${f(bx + k)} ${f(by + k * .4)}`;
      b += `<path d="${up}" stroke="${color}" stroke-width="2.6" stroke-linecap="round" fill="none"><animate attributeName="d" values="${up};${dn};${up}" dur="${sp}s" repeatCount="indefinite"/></path>`;
    }
    return `<g><g transform="translate(0,${y})">${b}</g><animateTransform attributeName="transform" type="translate" values="-400 20;${W / 2} -30;${W + 300} 10" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></g>`;
  }
  function hills(color, base, amp, off, op = 1) {
    let d = `M0 ${H} L0 ${base}`;
    for (let x = 0; x <= W; x += 48) {
      const y = base - Math.sin((x + off) / 260) * amp - Math.sin((x + off * 1.7) / 97) * amp * .35 - Math.cos((x + off) / 610) * amp * .6;
      d += ` L${x} ${f(y)}`;
    }
    return `<path d="${d} L${W} ${H} Z" fill="${color}" opacity="${op}"/>`;
  }
  // Nyasi zinazopepea upepo
  function grass(y, color, n = 46, h = 46) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = (i / n) * W + rnd() * 30, hh = h * (.6 + rnd() * .8), d = (4 + rnd() * 3).toFixed(1);
      const blades = `<path d="M-6 0 Q-10 ${-hh * .6} -16 ${-hh} Q-4 ${-hh * .55} 0 0 Z M-2 0 Q2 ${-hh * .7} 4 ${-hh * 1.15} Q8 ${-hh * .6} 4 0 Z M2 0 Q12 ${-hh * .5} 20 ${-hh * .85} Q10 ${-hh * .4} 8 0 Z"/>`;
      s += `<g transform="translate(${f(x)},${f(y + rnd() * 16)})"><g fill="${color}">${blades}<animateTransform attributeName="transform" type="skewX" values="0;6;-2;4;0" dur="${d}s" begin="-${d}s" repeatCount="indefinite"/></g></g>`;
    }
    return s;
  }
  const acacia = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})" fill="${c}"><path d="M-4 0 L-2 -95 Q-30 -120 -60 -128 L-55 -132 Q-20 -126 0 -108 Q10 -130 40 -140 L44 -136 Q18 -122 6 -100 L5 0 Z"/><ellipse cx="-70" cy="-140" rx="85" ry="16"/><ellipse cx="40" cy="-150" rx="95" ry="18"/><ellipse cx="-10" cy="-158" rx="70" ry="14"/></g>`;
  const baobab = (x, y, s, c, leaf) => `<g transform="translate(${x},${y}) scale(${s})" fill="${c}"><path d="M-34 0 Q-22 -80 -32 -150 Q-60 -172 -84 -204 L-75 -208 Q-52 -180 -30 -168 Q-30 -200 -42 -236 L-31 -238 Q-18 -202 -12 -172 Q0 -212 20 -240 L29 -234 Q12 -206 8 -170 Q30 -192 62 -208 L66 -199 Q38 -180 24 -150 Q20 -80 34 0 Z"/>${leaf ? `<g fill="${leaf}"><ellipse cx="-80" cy="-212" rx="26" ry="12"/><ellipse cx="-38" cy="-244" rx="22" ry="11"/><ellipse cx="24" cy="-246" rx="26" ry="12"/><ellipse cx="66" cy="-210" rx="24" ry="11"/></g>` : ''}</g>`;
  const giraffe = (x, y, s, c, flip) => `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})" fill="${c === 'auto' ? 'url(#gp)' : c}"><rect x="0" y="-64" width="5" height="64"/><rect x="12" y="-64" width="5" height="64"/><rect x="46" y="-66" width="5" height="66"/><rect x="58" y="-66" width="5" height="66"/><path d="M-6 -58 Q-6 -86 20 -90 L54 -94 Q68 -96 70 -84 L68 -60 Q40 -54 -6 -58 Z"/><path d="M54 -86 L86 -168 L98 -166 L70 -82 Z"/><path d="M84 -170 Q94 -184 112 -176 L116 -166 Q102 -166 96 -160 Z"/><rect x="90" y="-186" width="3" height="10"/><rect x="96" y="-187" width="3" height="10"/><path d="M-6 -80 L-14 -40 L-10 -40 L-3 -74 Z"/></g>`;
  const elephant = (x, y, s, c, flip) => `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})" fill="${c}"><path d="M0 0 L3 -40 Q-2 -70 22 -84 Q52 -98 92 -90 Q118 -86 128 -68 Q142 -64 148 -44 Q152 -26 150 -6 L144 -6 Q146 -26 140 -40 L136 -44 L134 0 L120 0 L118 -32 L62 -32 L60 0 L46 0 L44 -28 Q30 -26 22 -30 L20 0 Z"/><path d="M116 -84 Q100 -70 104 -50 Q112 -46 122 -56 Z" opacity=".55"/><path d="M140 -44 Q158 -40 162 -30 Q150 -34 138 -38 Z" fill="#f4efe2"/></g>`;
  const quad = (x, y, s, c, flip) => `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})" fill="${c}"><path d="M0 -50 Q10 -62 40 -62 L80 -62 Q92 -64 100 -78 L106 -92 Q112 -96 118 -90 L124 -78 Q126 -70 118 -66 L108 -56 Q104 -46 100 -40 L100 0 L94 0 L92 -34 L84 -36 L82 0 L76 0 L74 -36 L30 -36 L28 0 L22 0 L20 -36 L12 -38 L10 0 L4 0 L4 -40 Q-6 -36 -10 -20 L-8 -46 Z"/></g>`;
  const buffalo = (x, y, s, c, flip) => `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})" fill="${c}"><path d="M0 -40 Q4 -64 40 -66 L84 -64 Q100 -62 108 -50 Q122 -54 130 -46 Q136 -36 128 -30 L118 -28 L104 -26 L100 0 L92 0 L90 -26 L36 -28 L34 0 L26 0 L24 -28 Q10 -26 4 -32 L2 0 L-4 0 Z"/><path d="M104 -52 Q116 -70 132 -62 Q120 -60 112 -50 Z"/></g>`;
  const palm = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})" fill="${c}"><path d="M0 0 Q12 -120 60 -220 L68 -218 Q26 -120 14 0 Z"/><g transform="translate(64,-222)"><path d="M0 0 q-90 -14 -150 40 q70 -60 150 -40 q-70 -70 -150 -66 q90 -12 150 60 q24 -80 100 -106 q-66 56 -92 110 q80 -40 160 -6 q-92 -8 -150 22 Z"><animateTransform attributeName="transform" type="rotate" values="0;3;-2;0" dur="7s" repeatCount="indefinite"/></path></g></g>`;
  const herd = (fn, n, y, s, c, dur, dir = 1) => {
    let g = '';
    for (let i = 0; i < n; i++) g += fn(i * 120 * s + rnd() * 50, y + rnd() * 12, s * (.85 + rnd() * .3), c, dir < 0);
    const from = dir > 0 ? -900 : W + 200, to = dir > 0 ? W + 200 : -900;
    return `<g>${g}<animateTransform attributeName="transform" type="translate" from="${from} 0" to="${to} 0" dur="${dur}s" begin="-${f(rnd() * dur)}s" repeatCount="indefinite"/></g>`;
  };
  const shimmer = (y0, y1, n, c = '#fff') => Array.from({ length: n }, () => {
    const x = rnd() * W, y = y0 + rnd() * (y1 - y0), w = 40 + rnd() * 180, d = (3 + rnd() * 4).toFixed(1);
    return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="3" rx="1.5" fill="${c}" opacity=".2"><animate attributeName="opacity" values=".05;.45;.05" dur="${d}s" begin="-${d}s" repeatCount="indefinite"/></rect>`;
  }).join('');
  const flamingos = (x0, x1, y0, y1, n) => Array.from({ length: n }, () => {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), s = .5 + (y - y0) / (y1 - y0) * .7;
    return `<g transform="translate(${f(x)},${f(y)}) scale(${f(s)})" fill="#ff8fb1"><ellipse cx="0" cy="-18" rx="10" ry="6"/><path d="M6 -20 Q14 -36 8 -44 Q4 -48 8 -50 Q16 -46 12 -36 Q10 -26 8 -20 Z"/><rect x="-1" y="-14" width="1.6" height="14" fill="#c95a7c"/></g>`;
  }).join('');
  const balloon = (x, y, s, c1, c2) => `<g><g transform="translate(${x},${y}) scale(${s})"><path d="M0 -60 C40 -60 52 -20 30 14 L10 36 L-10 36 L-30 14 C-52 -20 -40 -60 0 -60 Z" fill="${c1}"/><path d="M0 -60 C14 -60 18 -20 10 14 L4 36 L-4 36 L-10 14 C-18 -20 -14 -60 0 -60 Z" fill="${c2}"/><rect x="-7" y="44" width="14" height="10" fill="#4a2c12"/><path d="M-9 36 L-6 44 M9 36 L6 44" stroke="#4a2c12" stroke-width="1.5"/></g><animateTransform attributeName="transform" type="translate" values="0 0;40 -30;80 -10;40 10;0 0" dur="40s" repeatCount="indefinite"/></g>`;
  const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${giraffeDef}${defs}</defs>${body}</svg>`;
  const ground = (c, y = H - 120) => `<rect y="${y}" width="${W}" height="${H - y}" fill="${c}"/>`;

  const S = [];

  // 1. Serengeti: tambarare za kijani, nyumbu wakihama, puto la hewa moto
  S.push({ park: 'Hifadhi ya Taifa Serengeti', area: 'Mara · Simiyu', svg: svg(
    sky('#4fb3e8', '#a9dcf0', '#f7e7a6', '#ffd98a') + sunDef('#fffbe6', '#ffd25e'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(1500, 560, 260)}${clouds(6, 90, 380)}
     ${balloon(420, 300, 1.4, '#e8423a', '#ffd23f')}${balloon(1180, 220, .8, '#1eb53a', '#ffd900')}
     ${flock(250, 7, 70)}
     ${hills('#9cc56a', 690, 26, 60, .9)}${hills('#6fae45', 760, 20, 310)}${hills('#4c9a36', 830, 14, 900)}
     ${acacia(1640, 820, 1.9, '#1f3d1a')}${acacia(240, 840, 1.3, '#1f3d1a')}${acacia(980, 800, .9, '#2c5424')}
     ${herd(quad, 9, 880, .55, '#2a2a22', 260)}${giraffe(1320, 860, 1.25, 'auto')}${giraffe(1390, 868, 1, 'auto', true)}
     ${ground('#3f8a2e', 930)}${grass(940, '#2f6f22', 54, 54)}` ) });

  // 2. Ngorongoro: kreta ya kijani, ziwa la Magadi na heroe
  S.push({ park: 'Hifadhi ya Ngorongoro', area: 'Arusha', svg: svg(
    sky('#3d8fd1', '#9fd0ee', '#e8f4e0') + sunDef('#ffffff', '#fff2b0'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(380, 260, 180)}${clouds(8, 120, 420, .9, 150)}
     <path d="M0 520 Q300 430 700 450 Q1100 470 1500 420 Q1760 400 1920 460 L1920 700 L0 700 Z" fill="#3f7f4a"/>
     <path d="M0 560 Q400 500 800 520 Q1200 540 1920 500 L1920 720 L0 720 Z" fill="#2f6b3c" opacity=".9"/>
     <path d="M0 690 Q480 640 960 650 Q1440 660 1920 640 L1920 ${H} L0 ${H} Z" fill="#8cbf55"/>
     <ellipse cx="1080" cy="760" rx="420" ry="54" fill="#9fd6e6"/><ellipse cx="1080" cy="752" rx="380" ry="30" fill="#c8eef4" opacity=".7"/>
     ${shimmer(735, 795, 10)}${flamingos(760, 1400, 740, 800, 70)}
     ${herd(quad, 6, 880, .5, '#2b2b22', 300, -1)}${herd(buffalo, 4, 930, .55, '#1d1d18', 340)}
     ${ground('#5e9e3a', 960)}${grass(970, '#3e7a28', 50, 44)}${flock(330, 6, 85, '#22331f', 10)}` ) });

  // 3. Mlima Kilimanjaro: theluji, msitu wa kijani na tembo
  S.push({ park: 'Mlima Kilimanjaro', area: 'Kilimanjaro', svg: svg(
    sky('#2f86d6', '#8fcaf0', '#fde6b8', '#ffcf8a') + sunDef('#fffbe6', '#ffd27a') + `<linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6c7fa0"/><stop offset="1" stop-color="#3d5a4a"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(1560, 300, 200)}
     <path d="M160 760 Q520 600 780 470 Q880 420 950 410 Q1030 405 1110 440 Q1320 540 1760 760 Z" fill="url(#mt)"/>
     <path d="M820 455 Q880 420 950 410 Q1030 405 1100 436 Q1060 452 1020 446 Q980 472 945 452 Q910 472 880 458 Q850 472 820 455 Z" fill="#fff"/>
     ${clouds(5, 480, 600, .95, 200)}
     ${hills('#3f7a45', 720, 30, 100)}${hills('#2f6a36', 790, 24, 500)}${hills('#5fa040', 860, 16, 260)}
     ${acacia(260, 900, 1.5, '#1b3518')}${acacia(1700, 910, 1.2, '#1b3518')}
     ${herd(elephant, 4, 940, .9, '#3a3a36', 320)}
     ${ground('#4a8f32', 960)}${grass(965, '#2f6f22', 52, 50)}${flock(200, 8, 75)}` ) });

  // 4. Tarangire: mibuyu mikubwa na makundi ya tembo
  S.push({ park: 'Hifadhi ya Taifa Tarangire', area: 'Manyara', svg: svg(
    sky('#58b4e6', '#bde4f2', '#f6e8b0') + sunDef('#fffbe6', '#ffe08a'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(560, 280, 200)}${clouds(6, 100, 360)}
     ${hills('#8bbb5c', 700, 22, 40)}${hills('#5d9e3c', 780, 18, 420)}
     <path d="M0 880 Q480 840 900 870 Q1400 905 1920 860 L1920 920 Q1400 960 900 925 Q480 895 0 935 Z" fill="#7cc4d8"/>${shimmer(860, 930, 8)}
     ${baobab(1500, 860, 1.9, '#3a2e22', '#4f8a32')}${baobab(320, 850, 1.3, '#3a2e22', '#4f8a32')}${baobab(1000, 790, .7, '#4a3c2c', '#5f9a3e')}
     ${herd(elephant, 5, 860, .8, '#45433e', 360, -1)}
     ${ground('#4f9534', 950)}${grass(955, '#33731f', 50, 48)}${flock(230, 6, 80, '#1d2d1a', 20)}` ) });

  // 5. Mikumi: tambarare za kijani, pundamilia na milima ya Uluguru
  S.push({ park: 'Hifadhi ya Taifa Mikumi', area: 'Morogoro', svg: svg(
    sky('#47a6e0', '#a7d8f0', '#e9f5d0') + sunDef('#ffffff', '#fff1a8') + zebraDef,
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(1380, 230, 170)}${clouds(7, 80, 380, .9)}
     ${hills('#5b8f6a', 600, 70, 700, .8)}${hills('#447a4c', 680, 46, 120)}${hills('#7fbf4d', 790, 18, 380)}
     ${acacia(1720, 860, 1.4, '#1e3a1a')}${acacia(160, 850, 1.1, '#1e3a1a')}
     ${herd(quad, 7, 900, .62, 'url(#zp)', 280)}${giraffe(980, 880, 1.15, 'auto')}
     ${ground('#56a03a', 940)}${grass(945, '#3a7d24', 54, 50)}${flock(260, 7, 72)}` ) });

  // 6. Ruaha: Mto Ruaha Mkuu, mibuyu na jua la jioni
  S.push({ park: 'Hifadhi ya Taifa Ruaha', area: 'Iringa', svg: svg(
    sky('#3e7fc4', '#f2b36b', '#ffd88a', '#ffe7b0') + sunDef('#fff6d8', '#ffb54d'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(980, 620, 300)}${clouds(5, 120, 360, .7)}
     ${hills('#6d8f4a', 700, 34, 200, .9)}${hills('#4d7a34', 770, 22, 640)}
     <path d="M0 850 Q500 800 980 830 Q1500 860 1920 810 L1920 900 Q1500 950 980 915 Q500 885 0 935 Z" fill="#f2c27a"/><path d="M0 870 Q500 830 980 855 Q1500 880 1920 840 L1920 880 Q1500 920 980 890 Q500 865 0 905 Z" fill="#9ccbd6" opacity=".8"/>${shimmer(845, 905, 9, '#fff4c8')}
     ${baobab(1560, 850, 2, '#2c2418', '#4c7a2c')}${baobab(300, 840, 1.4, '#2c2418', '#4c7a2c')}
     ${herd(elephant, 3, 840, .7, '#3a3530', 380)}${herd(buffalo, 5, 940, .6, '#1e1a14', 300, -1)}
     ${ground('#4a8a30', 960)}${grass(965, '#2f6a1e', 50, 50)}${flock(300, 6, 90, '#2a1a10', 5)}` ) });

  // 7. Ziwa Manyara: ukuta wa bonde la ufa, ziwa na heroe
  S.push({ park: 'Hifadhi ya Taifa Ziwa Manyara', area: 'Manyara · Arusha', svg: svg(
    sky('#4aa8e2', '#b5e0f2', '#eef8f0') + sunDef('#ffffff', '#fff4c0'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(1640, 210, 160)}${clouds(7, 90, 340)}
     <path d="M0 360 L520 330 L760 420 L0 700 Z" fill="#5d7f54"/><path d="M0 420 L560 380 L820 470 L0 760 Z" fill="#3f6d3e"/>
     <path d="M0 640 Q600 600 1200 620 Q1600 630 1920 600 L1920 ${H} L0 ${H} Z" fill="#7cb84a"/>
     <path d="M520 720 Q1100 680 1920 700 L1920 860 Q1200 880 600 840 Z" fill="#8fcfe0"/>${shimmer(700, 850, 14)}${flamingos(700, 1900, 720, 850, 90)}
     ${herd(giraffe, 3, 900, 1, 'auto', 360)}
     ${ground('#4f9a34', 950)}${grass(955, '#33781f', 52, 48)}${flock(230, 7, 76)}` ) });

  // 8. Nyerere: Mto Rufiji, minazi, boti ya safari na viboko
  S.push({ park: 'Hifadhi ya Taifa Nyerere', area: 'Pwani · Morogoro · Lindi', svg: svg(
    sky('#3b9ad8', '#a8daf0', '#f6efc4') + sunDef('#fffbe6', '#ffe28a'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(520, 300, 200)}${clouds(6, 90, 360)}
     ${hills('#4c8a48', 640, 24, 80)}${hills('#3a7a3a', 700, 16, 520)}
     <rect y="720" width="${W}" height="200" fill="#6fb3c6"/>${shimmer(730, 910, 16)}
     <g><g fill="#2b2b2b"><ellipse cx="0" cy="0" rx="40" ry="14"/><circle cx="34" cy="-8" r="6"/><circle cx="44" cy="-8" r="6"/></g><animateTransform attributeName="transform" type="translate" values="700 820;720 816;700 820" dur="6s" repeatCount="indefinite"/></g>
     <g fill="#2b2b2b"><ellipse cx="1100" cy="860" rx="52" ry="16"/><circle cx="1144" cy="850" r="7"/><circle cx="1156" cy="850" r="7"/></g>
     <g><g fill="#f4f0e4"><path d="M0 0 L180 0 L160 22 L14 22 Z"/><rect x="40" y="-30" width="100" height="30" fill="#1eb53a"/><rect x="40" y="-34" width="100" height="6" fill="#0d5a1e"/></g><animateTransform attributeName="transform" type="translate" from="-300 790" to="${W + 100} 790" dur="120s" repeatCount="indefinite"/></g>
     ${palm(1500, 940, 1.4, '#1c3a1c')}${palm(1700, 950, 1.1, '#1c3a1c')}${palm(150, 940, 1.2, '#1c3a1c')}
     ${ground('#4a9132', 930)}${grass(935, '#2f6f1f', 50, 46)}${flock(240, 8, 70)}` ) });

  // 9. Arusha: Mlima Meru, maziwa ya Momela na twiga
  S.push({ park: 'Hifadhi ya Taifa Arusha', area: 'Arusha', svg: svg(
    sky('#3f93d8', '#a9d6f0', '#eef7e0') + sunDef('#ffffff', '#fff2b0') + `<linearGradient id="mr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6e84"/><stop offset="1" stop-color="#355a40"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(320, 220, 160)}
     <path d="M600 720 L1020 300 L1080 330 L1120 290 L1520 720 Z" fill="url(#mr)"/><path d="M990 330 L1020 300 L1080 330 L1120 290 L1150 320 L1100 340 L1060 350 L1020 340 Z" fill="#f2f4f6" opacity=".85"/>
     ${clouds(6, 360, 520, .9, 190)}
     ${hills('#3d7d42', 700, 30, 200)}${hills('#5ea644', 790, 18, 700)}
     <ellipse cx="560" cy="860" rx="360" ry="36" fill="#8ccfd8"/><ellipse cx="1450" cy="880" rx="260" ry="28" fill="#9ed8de"/>${shimmer(830, 900, 10)}${flamingos(300, 820, 840, 880, 30)}
     ${giraffe(1050, 900, 1.3, 'auto')}${giraffe(1130, 905, 1.05, 'auto', true)}${giraffe(1220, 900, .9, 'auto')}
     ${ground('#4a9633', 940)}${grass(945, '#2f7320', 52, 48)}${flock(220, 6, 80)}` ) });

  // 10. Gombe: msitu mnene wa kijani na Ziwa Tanganyika
  S.push({ park: 'Hifadhi ya Taifa Gombe', area: 'Kigoma', svg: svg(
    sky('#3c8fd2', '#a0d2ee', '#e6f4ea') + sunDef('#ffffff', '#fff0b0'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(1500, 240, 170)}${clouds(7, 80, 360, .9)}
     <path d="M0 330 Q240 260 480 320 Q700 380 900 460 L900 ${H} L0 ${H} Z" fill="#2e6b34"/>
     <path d="M0 420 Q300 360 600 420 Q800 470 1000 560 L1000 ${H} L0 ${H} Z" fill="#3f8a3e"/>
     ${Array.from({ length: 40 }, () => { const x = rnd() * 950, y = 420 + rnd() * 500, r = 22 + rnd() * 30; return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${rnd() > .5 ? '#2c6a30' : '#4c9a44'}" opacity=".9"/>`; }).join('')}
     <rect x="900" y="600" width="${W - 900}" height="${H - 600}" fill="#4f9fc8"/>${shimmer(620, 1060, 18)}
     <g fill="#e9e4d4"><path d="M1300 760 Q1400 780 1520 760 L1505 774 Q1400 792 1314 776 Z"/><rect x="1398" y="700" width="4" height="62"/><path d="M1402 702 L1460 750 L1402 752 Z"/></g>
     ${flock(260, 7, 75, '#1c2e1a')}` ) });

  // 11. Saadani: msitu unakutana na bahari ya Hindi
  S.push({ park: 'Hifadhi ya Taifa Saadani', area: 'Pwani · Tanga', svg: svg(
    sky('#2f8fd6', '#9fd6f0', '#fff3d0') + sunDef('#fffbe6', '#ffe08a'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(1460, 380, 200)}${clouds(6, 90, 330)}
     <rect y="560" width="${W}" height="300" fill="#3aa0c8"/><rect y="560" width="${W}" height="40" fill="#7cc8e0" opacity=".7"/>${shimmer(580, 840, 20)}
     <path d="M0 760 Q600 720 1100 760 Q1500 790 1920 760 L1920 ${H} L0 ${H} Z" fill="#f2e2b4"/>
     <path d="M0 860 Q500 820 960 860 Q1400 895 1920 850 L1920 ${H} L0 ${H} Z" fill="#5fa244"/>
     ${palm(240, 900, 1.5, '#1d3d1d')}${palm(520, 880, 1.1, '#1d3d1d')}${palm(1680, 900, 1.3, '#1d3d1d')}
     ${herd(quad, 4, 940, .55, '#3a2e1e', 260)}${grass(965, '#3b7c26', 46, 46)}${flock(240, 6, 70, '#1f2a2e')}` ) });

  // 12. Katavi: uwanda wa mafuriko na makundi ya nyati
  S.push({ park: 'Hifadhi ya Taifa Katavi', area: 'Katavi', svg: svg(
    sky('#4aa2dc', '#b3dcef', '#f4ecc0') + sunDef('#fffbe6', '#ffe08a'),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${sun(420, 300, 210)}${clouds(7, 90, 380)}
     ${hills('#6a9a52', 680, 22, 120, .9)}${hills('#4f8a3c', 740, 16, 560)}
     <path d="M0 800 Q600 770 1200 800 Q1600 820 1920 790 L1920 840 Q1600 870 1200 850 Q600 820 0 850 Z" fill="#8cc8d8"/>${shimmer(790, 850, 10)}
     ${herd(buffalo, 10, 900, .58, '#1c1a16', 320)}${acacia(1580, 880, 1.6, '#1e3a1a')}
     ${ground('#58a03a', 940)}${grass(945, '#3a7d24', 54, 52)}${flock(250, 8, 78)}` ) });

  window.KU_SCENES = S.map(s => ({ title: s.park, park: s.park, area: s.area, by: 'Mchoro', url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.svg), art: true }));
})();
