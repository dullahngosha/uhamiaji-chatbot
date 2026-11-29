/* Picha za msingi zilizochorwa kwa SVG (mandhari ya Tanzania).
   Zinatumika mpaka mtumiaji aongeze picha zake (mf. kutoka Instagram ya Uhamiaji). */
(function () {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const W = 1920, H = 1080;

  function stars(n, maxY, op) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const r = rnd() * 1.6 + 0.3;
      s += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * maxY).toFixed(0)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(rnd() * op + 0.15).toFixed(2)}"/>`;
    }
    return s;
  }
  function acacia(x, y, s, fill) {
    return `<g transform="translate(${x},${y}) scale(${s})" fill="${fill}">
      <path d="M-4 0 L-2 -95 Q-30 -120 -60 -128 L-55 -132 Q-20 -126 0 -108 Q10 -130 40 -140 L44 -136 Q18 -122 6 -100 L5 0 Z"/>
      <ellipse cx="-70" cy="-140" rx="85" ry="16"/><ellipse cx="40" cy="-150" rx="95" ry="18"/>
      <ellipse cx="-10" cy="-158" rx="70" ry="14"/></g>`;
  }
  function giraffe(x, y, s, fill) {
    return `<g transform="translate(${x},${y}) scale(${s})" fill="${fill}">
      <path d="M0 0 L4 -60 L-2 -62 L-8 -64 Q-20 -66 -22 -78 L-40 -150 Q-44 -162 -36 -166 L-26 -168 Q-20 -160 -24 -152 L-6 -86 Q20 -84 44 -80 L50 -62 L52 0 L46 0 L44 -50 L16 -54 L12 0 Z"/></g>`;
  }
  function hills(color, base, amp, seedOff, op = 1) {
    let d = `M0 ${H} L0 ${base}`;
    for (let x = 0; x <= W; x += 60) {
      const y = base - Math.sin((x + seedOff) / 260) * amp - Math.sin((x + seedOff * 2) / 110) * amp * 0.25;
      d += ` L${x} ${y.toFixed(1)}`;
    }
    d += ` L${W} ${H} Z`;
    return `<path d="${d}" fill="${color}" opacity="${op}"/>`;
  }
  function birds(x, y, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const bx = x + rnd() * 260, by = y + rnd() * 120, k = 8 + rnd() * 10;
      s += `<path d="M${bx - k} ${by} Q${bx - k / 2} ${by - k / 2} ${bx} ${by} Q${bx + k / 2} ${by - k / 2} ${bx + k} ${by}" stroke="#1a1030" stroke-width="2.4" fill="none" opacity=".75"/>`;
    }
    return s;
  }
  const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;

  const scenes = [];

  // 1. Kilimanjaro alfajiri
  scenes.push({ title: 'Mlima Kilimanjaro, alfajiri', svg: svg(
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1b5a"/><stop offset=".45" stop-color="#c2477a"/><stop offset=".72" stop-color="#ff9a4d"/><stop offset="1" stop-color="#ffd27a"/></linearGradient>
     <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c8"/><stop offset=".4" stop-color="#ffd25e" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient>
     <linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3f7a"/><stop offset="1" stop-color="#2a1f45"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#s)"/>${stars(70, 300, .5)}
     <circle cx="1380" cy="640" r="260" fill="url(#sun)"/>
     <path d="M200 760 Q520 600 760 470 Q860 420 930 410 Q1010 405 1090 440 Q1300 540 1720 760 Z" fill="url(#m)"/>
     <path d="M800 455 Q860 420 930 410 Q1010 405 1080 436 Q1040 450 1000 446 Q960 470 925 452 Q890 470 860 458 Q830 470 800 455 Z" fill="#fdf7ff" opacity=".95"/>
     ${hills('#3a2440', 820, 30, 100)}${hills('#24142c', 900, 22, 400)}
     ${acacia(300, 930, 1.3, '#120a18')}${acacia(1560, 960, 1.6, '#120a18')}${giraffe(1180, 935, 1.1, '#120a18')}${giraffe(1250, 940, .9, '#120a18')}
     <rect y="${H - 140}" width="${W}" height="140" fill="#0d0712"/>` ) });

  // 2. Serengeti machweo
  scenes.push({ title: 'Mbuga ya Serengeti, machweo', svg: svg(
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a2f"/><stop offset=".55" stop-color="#ffb347"/><stop offset="1" stop-color="#ffe29a"/></linearGradient>
     <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe6"/><stop offset=".55" stop-color="#ffd25e"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#s)"/>
     <circle cx="960" cy="700" r="380" fill="url(#sun)"/><circle cx="960" cy="700" r="150" fill="#fff4cf"/>
     ${birds(560, 260, 7)}${birds(1250, 330, 5)}
     ${hills('#b4532a', 760, 26, 50, .55)}${hills('#7a2e1a', 830, 18, 300, .8)}
     <rect y="860" width="${W}" height="${H - 860}" fill="#2a0e08"/>
     ${acacia(980, 870, 2.2, '#2a0e08')}${acacia(260, 880, 1.2, '#2a0e08')}${acacia(1700, 885, 1.4, '#2a0e08')}
     ${giraffe(560, 870, 1.5, '#2a0e08')}${giraffe(1420, 875, 1.2, '#2a0e08')}` ) });

  // 3. Zanzibar bahari na jahazi
  scenes.push({ title: 'Pwani ya Zanzibar, jahazi', svg: svg(
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3c8c"/><stop offset=".5" stop-color="#e86a6a"/><stop offset="1" stop-color="#ffc07a"/></linearGradient>
     <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a070"/><stop offset=".25" stop-color="#3c6fb0"/><stop offset="1" stop-color="#0b2a5c"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#s)"/>${stars(40, 260, .4)}
     <circle cx="1300" cy="640" r="110" fill="#ffe7b0"/>
     <rect y="640" width="${W}" height="${H - 640}" fill="url(#sea)"/>
     ${Array.from({ length: 14 }, (_, i) => `<rect x="${1300 - 150 + rnd() * 100 - i * 4}" y="${660 + i * 22}" width="${300 - i * 14 + rnd() * 40}" height="4" rx="2" fill="#ffe7b0" opacity="${(.7 - i * .045).toFixed(2)}"/>`).join('')}
     <g fill="#0a0f24"><path d="M600 760 Q700 790 860 760 L840 780 Q720 800 615 778 Z"/><path d="M722 760 L728 540 Q800 600 850 740 Z" opacity=".95"/><path d="M728 540 L722 470 L726 470 L732 760 Z"/></g>
     <g fill="#0a0f24" opacity=".7" transform="translate(1500,700) scale(.5)"><path d="M600 760 Q700 790 860 760 L840 780 Q720 800 615 778 Z"/><path d="M722 760 L728 540 Q800 600 850 740 Z"/></g>
     <path d="M0 980 Q300 930 560 960 Q760 985 960 1080 L0 1080 Z" fill="#06102a"/>
     <g fill="#06102a"><path d="M150 980 Q170 860 230 760 L238 762 Q190 860 172 980 Z"/><path d="M234 760 q-80 -10 -140 30 q70 -50 140 -36 q-60 -60 -130 -60 q80 -8 136 50 q20 -70 90 -100 q-60 50 -70 100 q70 -30 140 0 q-80 -10 -126 16 Z"/></g>` ) });

  // 4. Usiku wa nyota juu ya mlima
  scenes.push({ title: 'Usiku wa nyota', svg: svg(
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030716"/><stop offset=".6" stop-color="#0f1f5a"/><stop offset="1" stop-color="#2a4a9a"/></linearGradient>
     <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".5"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></radialGradient>
     <linearGradient id="mw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fb8ff" stop-opacity="0"/><stop offset=".5" stop-color="#c9d6ff" stop-opacity=".22"/><stop offset="1" stop-color="#9fb8ff" stop-opacity="0"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#s)"/>
     <path d="M0 200 Q900 380 1920 120 L1920 330 Q900 560 0 420 Z" fill="url(#mw)"/>${stars(420, 760, .85)}
     <circle cx="1560" cy="220" r="160" fill="url(#glow)"/><circle cx="1560" cy="220" r="58" fill="#f2f5ff"/><circle cx="1584" cy="206" r="52" fill="#0b1846" opacity=".9"/>
     ${hills('#0a1236', 820, 70, 900)}${hills('#050a22', 900, 40, 200)}
     ${acacia(1250, 960, 1.5, '#02040f')}${acacia(380, 990, 1.1, '#02040f')}
     <rect y="${H - 100}" width="${W}" height="100" fill="#02040f"/>` ) });

  // 5. Rangi za bendera (abstract)
  scenes.push({ title: 'Rangi za Taifa', svg: svg(
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#060C24"/><stop offset="1" stop-color="#101E5A"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>
     <g opacity=".95" transform="rotate(-24 960 540)">
       <path d="M-400 380 Q480 260 960 380 T2400 380 L2400 520 Q1440 640 960 520 T-400 520 Z" fill="#1EB53A"/>
       <path d="M-400 520 Q480 400 960 520 T2400 520 L2400 552 Q1440 672 960 552 T-400 552 Z" fill="#FFD900"/>
       <path d="M-400 552 Q480 432 960 552 T2400 552 L2400 680 Q1440 800 960 680 T-400 680 Z" fill="#0a0a0a"/>
       <path d="M-400 680 Q480 560 960 680 T2400 680 L2400 712 Q1440 832 960 712 T-400 712 Z" fill="#FFD900"/>
       <path d="M-400 712 Q480 592 960 712 T2400 712 L2400 860 Q1440 980 960 860 T-400 860 Z" fill="#00A3DD"/>
     </g>${stars(120, H, .35)}
     <circle cx="1650" cy="180" r="300" fill="#FFD900" opacity=".06"/><circle cx="220" cy="920" r="380" fill="#0B72C8" opacity=".08"/>` ) });

  // 6. Ziwa asubuhi na mitumbwi
  scenes.push({ title: 'Ziwa Victoria, asubuhi', svg: svg(
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb6e6"/><stop offset=".6" stop-color="#cfe6f2"/><stop offset="1" stop-color="#fbe8c8"/></linearGradient>
     <linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd8e8"/><stop offset="1" stop-color="#3f7aa6"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#s)"/>
     <circle cx="560" cy="430" r="90" fill="#fff6dc" opacity=".95"/>
     ${hills('#8fb0c8', 610, 40, 120, .8)}${hills('#6f94b0', 640, 28, 700, .9)}
     <rect y="650" width="${W}" height="${H - 650}" fill="url(#w)"/>
     ${Array.from({ length: 18 }, () => `<rect x="${(rnd() * W).toFixed(0)}" y="${(680 + rnd() * 380).toFixed(0)}" width="${(60 + rnd() * 200).toFixed(0)}" height="3" rx="1.5" fill="#fff" opacity="${(rnd() * .35 + .1).toFixed(2)}"/>`).join('')}
     <g fill="#13283d"><path d="M820 800 Q960 830 1100 800 L1080 818 Q960 836 840 818 Z"/><rect x="955" y="742" width="5" height="64"/><circle cx="958" cy="736" r="9"/><path d="M930 770 L990 760 L992 766 L932 778 Z"/></g>
     <g fill="#13283d" opacity=".6" transform="translate(1320,720) scale(.55)"><path d="M820 800 Q960 830 1100 800 L1080 818 Q960 836 840 818 Z"/><rect x="955" y="742" width="5" height="64"/><circle cx="958" cy="736" r="9"/></g>
     ${birds(1300, 300, 6)}` ) });

  window.KU_SCENES = scenes.map(s => ({ title: s.title, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.svg) }));
})();
