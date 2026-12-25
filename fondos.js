/* Un fondo animado por proyecto, cada uno con algo de lo que hace ese sistema.
   Se mueven solos despacio y avanzan con el scroll, como el globo de Condor. Solo corren mientras se ven. */
(() => {
  const MUEVE = document.documentElement.classList.contains('motion');
  const TAU = Math.PI * 2;
  const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const vuelta = (v, m) => ((v % m) + m) % m;
  // n piezas repartidas en una grilla desordenada: no se amontonan.
  const sembrar = (n, semilla) => {
    const r = azar(semilla), cols = Math.ceil(Math.sqrt(n)), filas = Math.ceil(n / cols);
    return Array.from({ length: n }, (_, i) => ({ x: (i % cols + .15 + r() * .7) / cols, y: (Math.floor(i / cols) + .15 + r() * .7) / filas, a: r(), b: r(), c: r() }));
  };

  /* ---------- lavadero: espuma que sube y el agua que pasa */
  const espuma = {
    piezas: () => sembrar(30, 11),
    pintar(g, W, H, t, s, P, k) {
      const haz = vuelta(t * .05 + s * .9, 1.6) - .3, x = haz * W;
      const l = g.createLinearGradient(x - W * .18, 0, x + W * .18, H * .35);
      l.addColorStop(0, 'rgba(255,226,170,0)'); l.addColorStop(.5, 'rgba(255,226,170,.09)'); l.addColorStop(1, 'rgba(255,226,170,0)');
      g.fillStyle = l; g.fillRect(0, 0, W, H);
      P.forEach((p, i) => {
        const r = (6 + p.a * p.a * 40) * k, y = vuelta(p.y * H - t * (8 + p.b * 16) - s * H * (.5 + p.a), H + r * 2) - r;
        const px = p.x * W + Math.sin(t * .6 + p.c * TAU) * 14 * k;
        g.beginPath(); g.arc(px, y, r, 0, TAU); g.fillStyle = 'rgba(190,220,255,.07)'; g.fill();
        g.lineWidth = 1.4 * k; g.strokeStyle = i % 3 ? 'rgba(236,196,140,.55)' : 'rgba(170,215,255,.55)'; g.stroke();
        g.beginPath(); g.arc(px, y, r * .68, Math.PI * 1.1, Math.PI * 1.45); g.lineWidth = Math.max(1, r * .09); g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke();
      });
    }
  };

  /* ---------- sanguchería: los ingredientes del pedido, flotando */
  const COMIDA = [
    (g, r) => { g.fillStyle = '#ffd45c'; g.beginPath(); g.roundRect(-r, -r, r * 2, r * 2, r * .18); g.fill(); g.fillStyle = '#e8b530'; [[-.4, -.3, .22], [.35, .15, .28], [-.1, .5, .14]].forEach(([x, y, q]) => { g.beginPath(); g.arc(x * r, y * r, q * r, 0, TAU); g.fill(); }); },
    (g, r) => { g.fillStyle = '#6fbf4a'; g.beginPath(); for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU, q = r * (1.05 + .16 * Math.sin(a * 9)); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q * .8); } g.fill(); g.strokeStyle = '#d7f0b8'; g.lineWidth = r * .08; g.beginPath(); g.moveTo(-r * .7, 0); g.quadraticCurveTo(0, -r * .12, r * .7, 0); g.stroke(); },
    (g, r) => { g.strokeStyle = '#ffe9f0'; g.lineWidth = r * .16; [1, .66, .34].forEach(q => { g.beginPath(); g.arc(0, 0, r * q, 0, TAU); g.stroke(); }); },
    (g, r) => { g.fillStyle = '#ff6a55'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = '#ffb4a4'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.ellipse(Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .26, r * .14, a, 0, TAU); g.fill(); } },
    (g, r) => { g.fillStyle = '#ffedc2'; [[-.6, -.2, .5], [.4, -.5, -.7], [.2, .55, 1.9]].forEach(([x, y, a]) => { g.beginPath(); g.ellipse(x * r, y * r, r * .3, r * .17, a, 0, TAU); g.fill(); }); }
  ];
  const ingredientes = {
    piezas: () => sembrar(22, 23),
    pintar(g, W, H, t, s, P, k) {
      P.forEach((p, i) => {
        const r = (14 + p.a * 24) * k, y = vuelta(p.y * H + t * (5 + p.b * 8) + s * H * (.35 + p.a * .7), H + r * 3) - r * 1.5;
        g.save(); g.translate(p.x * W + Math.sin(t * .4 + p.c * TAU) * 12 * k, y); g.rotate(p.c * TAU + t * (p.b - .5) * .4 + s * (i % 2 ? 3 : -3)); g.globalAlpha = .5 + p.b * .35;
        COMIDA[i % COMIDA.length](g, r); g.restore();
      });
    }
  };

  /* ---------- Easy Cut: mechones que ondean y tijeras que cortan al bajar */
  function tijera(g, r, abre) {
    g.lineCap = 'round'; g.lineWidth = r * .09;
    [1, -1].forEach(l => {
      g.save(); g.rotate(l * abre);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 1.1, -l * r * .05); g.stroke();
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * .55, l * r * .28); g.stroke();
      g.beginPath(); g.arc(-r * .78, l * r * .42, r * .25, 0, TAU); g.stroke();
      g.restore();
    });
  }
  const mechones = {
    piezas: () => sembrar(5, 37),
    pintar(g, W, H, t, s, P, k) {
      for (let m = 0; m < 3; m++) {
        const base = H * (.16 + m * .34);
        for (let h = 0; h < 14; h++) {
          g.beginPath();
          for (let i = 0; i <= 40; i++) {
            const u = i / 40, x = u * W * 1.1 - W * .05;
            const y = base + h * 5 * k * (1 + Math.sin(u * 4 + m) * .8) + Math.sin(u * 5.5 + t * .5 + m * 2 + s * 5 + h * .09) * (34 + h) * k + (u - .5) * H * .12 * (m - 1);
            g[i ? 'lineTo' : 'moveTo'](x, y);
          }
          g.lineWidth = 1.1 * k; g.strokeStyle = 'rgba(255,' + (98 + h * 8) + ',' + (189 + h * 3) + ',' + (.13 + (h % 3) * .07) + ')'; g.stroke();
        }
      }
      P.forEach((p, i) => {
        const r = (20 + p.a * 22) * k, y = vuelta(p.y * H - s * H * (.4 + p.b * .5) - t * 4, H + r * 4) - r * 2;
        g.save(); g.translate(p.x * W, y); g.rotate(p.c * TAU + Math.sin(t * .3 + i) * .25 + s * 2);
        g.strokeStyle = 'rgba(255,234,246,.55)'; tijera(g, r, .06 + Math.abs(Math.sin(t * 1.1 + i * 1.7 + s * 14)) * .38); g.restore();
      });
    }
  };

  /* ---------- Sobremesa: el vapor del café y los granos sobre el mantel */
  const cafe = {
    piezas: () => sembrar(20, 41),
    pintar(g, W, H, t, s, P, k) {
      g.lineCap = 'round';
      [.06, .46, .9].forEach((cx, m) => {
        for (let h = 0; h < 3; h++) {
          const x0 = cx * W + (h - 1) * 26 * k, alto = H * (.5 + h * .08);
          g.beginPath();
          for (let i = 0; i <= 30; i++) {
            const u = i / 30, x = x0 + Math.sin(u * 7 - t * 1.1 - s * 8 + h * 1.6 + m) * (6 + u * 30) * k;
            g[i ? 'lineTo' : 'moveTo'](x, H - u * alto);
          }
          const l = g.createLinearGradient(0, H, 0, H - alto);
          l.addColorStop(0, 'rgba(46,105,66,0)'); l.addColorStop(.35, 'rgba(46,105,66,.3)'); l.addColorStop(1, 'rgba(46,105,66,0)');
          g.lineWidth = 9 * k; g.strokeStyle = l; g.stroke();
        }
      });
      P.forEach((p, i) => {
        const r = (8 + p.a * 9) * k, y = vuelta(p.y * H + s * H * (.3 + p.b * .6) + t * 3, H + r * 4) - r * 2;
        g.save(); g.translate(p.x * W, y); g.rotate(p.c * TAU + s * (i % 2 ? 4 : -4)); g.globalAlpha = .62;
        g.fillStyle = '#7a4a26'; g.beginPath(); g.ellipse(0, 0, r, r * .68, 0, 0, TAU); g.fill();
        g.strokeStyle = '#dcebe0'; g.lineWidth = r * .15; g.beginPath(); g.moveTo(-r * .8, 0); g.bezierCurveTo(-r * .3, -r * .45, r * .3, r * .45, r * .8, 0); g.stroke(); g.restore();
      });
    }
  };

  /* ---------- Rutina: el pulso que se dibuja y los discos que giran */
  const LATIDO = [[0, 0], [.38, 0], [.43, -.14], [.47, 0], [.52, 0], [.55, .22], [.59, -1], [.63, .45], [.67, 0], [.76, -.22], [.84, 0], [1, 0]];
  const pulso = {
    piezas: () => sembrar(7, 53),
    pintar(g, W, H, t, s, P, k) {
      P.forEach((p, i) => {
        const r = (34 + p.a * 62) * k, y = vuelta(p.y * H - s * H * (.25 + p.b * .4), H + r * 2) - r;
        g.save(); g.translate(p.x * W, y); g.rotate(t * .12 * (i % 2 ? 1 : -1) + s * 5 * (i % 2 ? 1 : -1));
        g.strokeStyle = 'rgba(20,26,44,.13)';
        g.lineWidth = r * .2; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
        g.lineWidth = r * .07; g.beginPath(); g.arc(0, 0, r * .3, 0, TAU); g.stroke();
        for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(0, 0, r * .62, q * TAU / 3, q * TAU / 3 + 1.2); g.stroke(); }
        g.restore();
      });
      g.lineJoin = g.lineCap = 'round';
      [[.2, 'rgba(197,35,40,', 0], [.84, 'rgba(31,143,85,', .5]].forEach(([alto, color, fase]) => {
        const paso = Math.max(260, W * .34), corre = (t * 60 + s * W * 1.4 + fase * paso);
        const cabeza = vuelta(corre, W + 260);
        const tramoLinea = (desde, hasta, a) => {
          if (hasta <= desde) return;
          g.save(); g.beginPath(); g.rect(desde, 0, hasta - desde, H); g.clip(); g.beginPath();
          for (let x0 = -paso; x0 < W + paso; x0 += paso) LATIDO.forEach(([x, y], i) => g[x0 === -paso && !i ? 'moveTo' : 'lineTo'](x0 + x * paso, H * alto + y * 62 * k));
          g.lineWidth = 3 * k; g.strokeStyle = color + a + ')'; g.stroke(); g.restore();
        };
        tramoLinea(0, W, .14); tramoLinea(cabeza - 260, Math.min(cabeza, W), .75);
      });
    }
  };

  /* ---------- UDX: garabatos de cuaderno que se van dibujando, uniendo alumnos con profes */
  const birrete = [[[-1, -.1], [0, -.55], [1, -.1], [0, .35], [-1, -.1]], [[-.55, .12], [-.55, .55], [0, .75], [.55, .55], [.55, .12]], [[1, -.1], [1, .5]]];
  const lapiz = [[[-1, .35], [.55, .35], [1, 0], [.55, -.35], [-1, -.35], [-1, .35]], [[.55, .35], [.55, -.35]], [[-.65, .35], [-.65, -.35]]];
  const libro = [[[0, -.45], [-1, -.65], [-1, .5], [0, .7], [1, .5], [1, -.65], [0, -.45], [0, .7]]];
  const globito = [[[-1, -.6], [1, -.6], [1, .35], [-.2, .35], [-.6, .8], [-.55, .35], [-1, .35], [-1, -.6]], [[-.6, -.25], [.6, -.25]], [[-.6, .05], [.25, .05]]];
  const estrella = [Array.from({ length: 11 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; })];
  const DIBUJOS = [birrete, lapiz, libro, globito, estrella];
  function trazo(g, puntos, cuanto) {
    let total = 0; const L = puntos.slice(1).map((p, i) => { const d = Math.hypot(p[0] - puntos[i][0], p[1] - puntos[i][1]); total += d; return d; });
    let queda = total * cuanto; g.beginPath(); g.moveTo(puntos[0][0], puntos[0][1]);
    for (let i = 0; i < L.length && queda > 0; i++) { const u = Math.min(1, queda / L[i]); g.lineTo(puntos[i][0] + (puntos[i + 1][0] - puntos[i][0]) * u, puntos[i][1] + (puntos[i + 1][1] - puntos[i][1]) * u); queda -= L[i]; }
    g.stroke();
  }
  const garabatos = {
    piezas: () => sembrar(12, 67),
    pintar(g, W, H, t, s, P, k) {
      const avance = MUEVE ? .25 + s * 1.5 + Math.min(t * .12, .35) : 2;
      g.lineCap = g.lineJoin = 'round';
      const pos = P.map((p, i) => [p.x * W + Math.sin(t * .35 + i) * 5 * k, p.y * H + Math.cos(t * .3 + i * 2) * 5 * k]);
      g.setLineDash([2 * k, 9 * k]); g.lineDashOffset = -t * 14; g.lineWidth = 2.2 * k; g.strokeStyle = 'rgba(31,143,85,.5)';
      for (let i = 0; i + 1 < pos.length; i += 2) {
        const [a, b] = [pos[i], pos[i + 1]];
        g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 80 * k, b[0], b[1]); g.stroke();
      }
      g.setLineDash([]);
      pos.forEach(([x, y], i) => {
        const r = (22 + P[i].a * 18) * k, cuanto = Math.min(1, Math.max(0, avance * 1.3 - P[i].c * .7));
        g.save(); g.translate(x, y); g.rotate((P[i].b - .5) * .6 + Math.sin(t * .5 + i) * .05); g.scale(r, r);
        g.lineWidth = 2.4 * k / r; g.strokeStyle = i % 4 === 3 ? 'rgba(197,35,40,.45)' : 'rgba(31,79,216,.45)';
        DIBUJOS[i % DIBUJOS.length].forEach(linea => trazo(g, linea, cuanto)); g.restore();
      });
    }
  };

  const FONDOS = { lavadero: espuma, sangucheria: ingredientes, easycut: mechones, sobremesa: cafe, rutina: pulso, udx: garabatos };

  document.querySelectorAll('.escenario[data-p], .ficha-tapa[data-p]').forEach(caja => {
    const fondo = FONDOS[caja.dataset.p]; if (!fondo) return;
    const lienzo = document.createElement('canvas'), g = lienzo.getContext('2d'); if (!g || !g.roundRect) return;
    lienzo.className = 'fondo-vivo'; lienzo.setAttribute('aria-hidden', 'true'); caja.prepend(lienzo);
    const piezas = fondo.piezas();
    let W = 0, H = 0, id = 0, ve = false, inicio = 0;
    // Cuánto se bajó desde que la escena asomó por abajo: 0 al entrar, 1 una pantalla después.
    const bajada = () => Math.max(0, (innerHeight - caja.getBoundingClientRect().top) / innerHeight - .35);
    const pintar = ahora => {
      const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (w !== W || h !== H) { W = w; H = h; lienzo.width = w * dpr; lienzo.height = h * dpr; }
      if (!inicio) inicio = ahora;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      fondo.pintar(g, W, H, MUEVE ? (ahora - inicio) / 1000 : 0, MUEVE ? bajada() : .4, piezas, W < 700 ? .72 : 1);
    };
    // Las escenas quedan quietas y la siguiente las tapa: la que ya está tapada no se dibuja.
    const tapada = () => { const sig = caja.nextElementSibling; return MUEVE && caja.classList.contains('escenario') && sig && sig.getBoundingClientRect().top <= caja.getBoundingClientRect().top + 2; };
    const paso = ahora => { id = 0; if (!ve || document.hidden) return; if (!tapada()) pintar(ahora); if (MUEVE) id = requestAnimationFrame(paso); };
    const arrancar = () => { if (!id && ve) id = requestAnimationFrame(paso); };
    new IntersectionObserver(es => { ve = es[es.length - 1].isIntersecting; arrancar(); }).observe(caja);
    new ResizeObserver(arrancar).observe(caja);
    document.addEventListener('visibilitychange', arrancar);
  });
})();
