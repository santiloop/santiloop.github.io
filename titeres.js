/* Historias con títeres de sombra: recortes de papel negro colgados de hilos, con su sombra en la pared.
   Cada proyecto tiene cuatro escenas; se avanza deslizando, tocando, con las flechas o con los botones.
   Este archivo se baja recién cuando alguien abre una historia. */
var Puppets = (function () {
  'use strict';
  var W = 800, H = 600, INK = '#151515';
  var GEL = { red: '#d6452f', green: '#3a9d62', yellow: '#f2c14e', blue: '#3f5fd9', board: '#24392f', chalk: '#ebe7dd', paper: '#f4f0e7' };

  function mix(a, b, x) { return a + (b - a) * x; }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  // value per scene, eased between scenes
  function K(p, arr) {
    var n = arr.length;
    if (p <= 0) return arr[0];
    if (p >= n - 1) return arr[n - 1];
    var i = Math.floor(p), f = smooth(p - i);
    return mix(arr[i], arr[i + 1], f);
  }
  function on(p, i, w) { return clamp(1 - Math.abs(p - i) / (w || 0.6), 0, 1); }

  // ---------------------------------------------------------------- drawing primitives (current fill = ink)
  function capsule(c, len, w1, w2) {
    c.beginPath(); c.moveTo(-w1 / 2, 0); c.lineTo(w1 / 2, 0); c.lineTo(w2 / 2, len); c.lineTo(-w2 / 2, len); c.closePath(); c.fill();
    c.beginPath(); c.arc(0, 0, w1 / 2, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, len, w2 / 2, 0, Math.PI * 2); c.fill();
  }
  function limb(c, x, y, a1, a2, L1, L2, w1, w2, bulge, end, endGlobal) {
    c.save(); c.translate(x, y); c.rotate(-a1);
    capsule(c, L1, w1, w1 * 0.8);
    if (bulge) { c.beginPath(); c.ellipse(w1 * 0.2, L1 * 0.42, w1 / 2 + bulge, L1 * 0.3, 0, 0, Math.PI * 2); c.fill(); }
    c.translate(0, L1); c.rotate(-a2);
    capsule(c, L2, w1 * 0.78, w2);
    if (end) { c.translate(0, L2); if (endGlobal) c.rotate(a1 + a2); end(c); }
    c.restore();
  }
  function hand(w) {
    return function (c) {
      c.beginPath(); c.ellipse(0, w * 0.55, w * 0.55, w * 0.85, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(w * 0.5, w * 0.2, w * 0.2, w * 0.42, -0.6, 0, Math.PI * 2); c.fill();
    };
  }
  function foot(c) { c.beginPath(); c.ellipse(9, 3, 17, 7, 0, 0, Math.PI * 2); c.fill(); }
  function cut(c, fn) { c.save(); c.globalCompositeOperation = 'destination-out'; fn(c); c.restore(); }
  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  /* person: origin at the hips, facing right (f = -1 mirrors).
     P: x, y, s, f, mus (0..1), hair ('short'|'bun'|'cap'|'curly'), curl (0..1), skirt, armF, armB [shoulder, elbow], legs [hipB, kneeB, hipF, kneeF],
        smile, cape, noArms, propF(c), propB(c) */
  function person(c, P) {
    var s = P.s || 1, f = P.f || 1, mus = P.mus || 0;
    c.save(); c.translate(P.x, P.y); c.scale(f * s, s); c.rotate(P.lean || 0);
    c.fillStyle = INK;
    var Ws = 60 + 36 * mus, Ww = 40 + 16 * mus, shY = -98;
    var Lu = 62, Lf = 56, aw = 17 + 11 * mus, fw = 12 + 5 * mus;
    var legW = P.skirt ? 13 : 21 + 6 * mus;
    var lg = P.legs || [0.02, 0, -0.04, 0];
    var aB = P.armB || [0.08, 0.15], aF = P.armF || [-0.04, 0.12];
    if (!P.noArms) limb(c, -6, shY + 9, aB[0], aB[1], Lu, Lf, aw * 0.92, fw * 0.92, mus * 6, function (cc) { hand(fw)(cc); if (P.propB) P.propB(cc); });
    limb(c, -6, 0, lg[0], lg[1], 74, 70, legW, legW * 0.75, 0, foot, true);
    limb(c, 6, 0, lg[2], lg[3], 74, 70, legW, legW * 0.75, 0, foot, true);
    if (P.skirt) {
      c.beginPath(); c.moveTo(-Ww / 2 - 2, -34); c.lineTo(Ww / 2 + 2, -34);
      c.quadraticCurveTo(Ww / 2 + 22, 30, Ww / 2 + 30, 74); c.lineTo(-Ww / 2 - 30, 74); c.quadraticCurveTo(-Ww / 2 - 22, 30, -Ww / 2 - 2, -34); c.fill();
    }
    // torso
    c.beginPath();
    c.moveTo(-Ws / 2 + 4, shY + 8);
    c.quadraticCurveTo(-Ws / 2 + 2, shY - 6, -Ws / 2 + 16, shY - 8);
    c.lineTo(Ws / 2 - 16, shY - 8);
    c.quadraticCurveTo(Ws / 2 - 2, shY - 6, Ws / 2 - 4, shY + 8);
    c.lineTo(Ww / 2 + 2, shY + 62); c.lineTo(Ww / 2 + 5, 8); c.lineTo(-Ww / 2 - 5, 8); c.lineTo(-Ww / 2 - 2, shY + 62);
    c.closePath(); c.fill();
    if (mus > 0.05) { c.beginPath(); c.ellipse(Ws * 0.2, shY + 28, 12 + 16 * mus, 16 + 8 * mus, 0, 0, Math.PI * 2); c.fill(); }
    if (P.cape) {
      c.beginPath(); c.moveTo(-14, shY - 6); c.lineTo(20, shY - 6); c.quadraticCurveTo(70, shY + 40, 92, 52); c.lineTo(-58, 52); c.quadraticCurveTo(-52, shY + 30, -14, shY - 6); c.fill();
    }
    // head
    c.save(); c.translate(0, shY - 10); c.rotate(-(P.tilt || 0)); c.translate(0, -(shY - 10));
    c.fillRect(-7, shY - 24, 15, 28);
    c.beginPath(); c.ellipse(3, shY - 48, 24, 28, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(22, shY - 61); c.lineTo(35, shY - 46); c.lineTo(23, shY - 41); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(16, shY - 29, 10, 8, 0.4, 0, Math.PI * 2); c.fill();
    var hair = P.hair || 'short';
    if (hair === 'curly') {
      var h = P.curl == null ? 1 : P.curl;
      for (var i = 0; i < 16; i++) {
        var a = Math.PI * (0.92 + i / 15 * 1.25), rr = 25 + 16 * h;
        c.beginPath(); c.arc(-2 + Math.cos(a) * rr, shY - 50 + Math.sin(a) * rr * 1.05, 8 + 10 * h + (i % 3) * 2 * h, 0, Math.PI * 2); c.fill();
      }
    }
    c.beginPath(); c.ellipse(-2, shY - 60, 26, 20, -0.15, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(-14, shY - 46, 14, 18, 0, 0, Math.PI * 2); c.fill();
    if (hair === 'bun') { c.beginPath(); c.arc(-27, shY - 60, 12, 0, Math.PI * 2); c.fill(); }
    if (hair === 'cap') {
      c.beginPath(); c.ellipse(-1, shY - 66, 27, 15, 0, Math.PI, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(12, shY - 68); c.lineTo(48, shY - 61); c.lineTo(46, shY - 57); c.lineTo(12, shY - 59); c.closePath(); c.fill();
    }
    // cut-out eye (the wall shows through) and smile
    cut(c, function (cc) { cc.beginPath(); cc.ellipse(15, shY - 53, 5.6, 2.7, -0.1, 0, Math.PI * 2); cc.fill(); });
    c.beginPath(); c.arc(17, shY - 53, 1.7, 0, Math.PI * 2); c.fill();
    if (P.smile) cut(c, function (cc) { cc.lineWidth = 2.4; cc.lineCap = 'round'; cc.beginPath(); cc.arc(19, shY - 38, 6, 0.25, 1.35); cc.stroke(); });
    c.restore();
    if (!P.noArms) limb(c, 6, shY + 9, aF[0], aF[1], Lu, Lf, aw, fw, mus * 7, function (cc) { hand(fw)(cc); if (P.propF) P.propF(cc); });
    c.restore();
  }

  function bubble(c, x, y, w, h, text, tail, alpha, opt) {
    if (alpha <= 0.01) return;
    opt = opt || {};
    c.save(); c.globalAlpha = alpha;
    c.translate(x + w / 2, y + h / 2); c.scale(0.85 + 0.15 * alpha, 0.85 + 0.15 * alpha); c.translate(-(x + w / 2), -(y + h / 2));
    c.fillStyle = opt.fill || INK;
    rrect(c, x, y, w, h, opt.square ? 6 : h / 2); c.fill();
    if (tail) { c.beginPath(); c.moveTo(tail[0] - 10, y + h - 2); c.lineTo(tail[0] + 10, y + h - 2); c.lineTo(tail[1], tail[2]); c.closePath(); c.fill(); }
    c.font = (opt.weight || 600) + ' ' + (opt.size || 21) + 'px Archivo, Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (opt.label) { cut(c, function (cc) { cc.font = '500 12px "Plex Mono", monospace'; cc.textAlign = 'left'; cc.fillText(opt.label, x + 16, y + 14); }); }
    cut(c, function (cc) { cc.font = c.font; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(text, x + w / 2, y + h / 2 + (opt.label ? 6 : 1)); });
    c.restore();
  }
  function cloud(c, x, y, r) { [[0, 0, 1], [r * 0.8, -r * 0.2, 0.8], [-r * 0.8, -r * 0.1, 0.75], [r * 0.3, -r * 0.7, 0.8]].forEach(function (q) { c.beginPath(); c.arc(x + q[0], y + q[1], r * q[2], 0, Math.PI * 2); c.fill(); }); }
  function star(c, x, y, r, rot) {
    c.beginPath();
    for (var i = 0; i < 8; i++) { var a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.38 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }
  function tickShape(c, x, y, s, w) {
    c.save(); c.lineWidth = w || 26; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle;
    c.beginPath(); c.moveTo(x - 50 * s, y); c.lineTo(x - 15 * s, y + 36 * s); c.lineTo(x + 58 * s, y - 44 * s); c.stroke(); c.restore();
  }
  function wheel(c, x, y, r, rot) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    cut(c, function (cc) { cc.beginPath(); cc.arc(x, y, r * 0.48, 0, Math.PI * 2); cc.fill(); });
    c.beginPath(); c.arc(x, y, r * 0.24, 0, Math.PI * 2); c.fill();
    for (var i = 0; i < 4; i++) { var a = rot + i * Math.PI / 2; c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-2.5, 0, 5, r * 0.46); c.restore(); }
  }

  // ---------------------------------------------------------------- stories
  var STORIES = {};

  // 2. gym: week 1 → 16, the body grows
  STORIES.gym = {
    labels: { es: ['Semana 1', 'Semana 6', 'Semana 12', 'Semana 16'], en: ['Week 1', 'Week 6', 'Week 12', 'Week 16'] },
    draw: function (c, p, t, S) {
      var L = S.lang, mus = K(p, [0, 0.38, 0.72, 1]);
      var settle = 1 - Math.min(1, Math.abs(p - Math.round(p)) * 3);
      c.fillStyle = INK;
      // bench
      c.fillRect(60, 470, 170, 16); c.fillRect(75, 486, 12, 62); c.fillRect(200, 486, 12, 62);
      // hanging week sign
      S.hang(c, 150, 60, 0, function () {
        rrect(c, 46, 62, 208, 62, 8); c.fillStyle = INK; c.fill();
        var wk = S.labels[Math.round(clamp(p, 0, 3))].toUpperCase();
        cut(c, function (cc) { cc.font = '800 30px Archivo, "Arial Narrow", Arial, sans-serif'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(wk, 150, 95); });
      });
      // progress chart
      S.hang(c, 660, 110, 1, function () {
        c.fillStyle = INK; c.fillRect(560, 112, 200, 210);
        cut(c, function (cc) { cc.fillRect(572, 124, 176, 186); });
        var hs = [K(p, [30, 40, 50, 60]), K(p, [30, 70, 90, 105]), K(p, [30, 80, 125, 150]), K(p, [30, 92, 140, 175])];
        hs.forEach(function (h, i) { c.fillStyle = i === 3 ? GEL.blue : INK; c.fillRect(584 + i * 40, 302 - h, 26, h); });
        c.fillStyle = INK;
      });
      // trophy at the end
      var tr = K(p, [0, 0, 0, 1]);
      if (tr > 0.02) {
        c.save(); c.translate(660, 548); c.scale(tr, tr);
        c.fillStyle = INK; c.fillRect(-34, -18, 68, 18); c.fillRect(-8, -60, 16, 44);
        c.fillStyle = GEL.yellow; c.beginPath(); c.moveTo(-40, -130); c.lineTo(40, -130); c.quadraticCurveTo(38, -66, 0, -60); c.quadraticCurveTo(-38, -66, -40, -130); c.fill();
        c.lineWidth = 7; c.strokeStyle = GEL.yellow; c.beginPath(); c.arc(-40, -108, 14, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(40, -108, 14, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
        c.restore(); c.fillStyle = INK;
      }
      // athlete with dumbbells
      var db = K(p, [0.65, 1, 1.35, 0]);
      function dumbbell(cc) {
        if (db < 0.05) return;
        cc.save(); cc.translate(0, 8); cc.fillRect(-26 * db, -3, 52 * db, 6);
        cc.fillRect(-30 * db, -12 * db, 9 * db, 24 * db); cc.fillRect(21 * db, -12 * db, 9 * db, 24 * db);
        cc.restore();
      }
      var curl = Math.sin(t * 3.2) * 0.4 * settle;
      S.hang(c, 345, 222, 2, function () {
        person(c, {
          x: 345, y: 395, f: 1, mus: mus, smile: p > 2.5,
          armF: [K(p, [0.08, 0.18, 2.95, 1.5]), K(p, [0.2, 2.2 + curl * on(p, 1, 0.5), 0.15, 1.85])],
          armB: [K(p, [0.0, 0.1, 2.85, -1.4]), K(p, [0.2, 0.35, 0.2, -1.8])],
          propF: dumbbell, propB: dumbbell
        });
      });
    }
  };

  // 4. UDX: in class → raises a hand → the teacher explains → a 10
  STORIES.udx = {
    labels: { es: ['En clase', 'Levanta la mano', 'Su profe le explica', 'Examen: 10'], en: ['In class', 'Raises a hand', 'Gets help', 'Test: 10/10'] },
    draw: function (c, p, t, S) {
      c.fillStyle = INK;
      // blackboard
      S.hang(c, 170, 36, 0, function () {
        c.fillStyle = INK; c.fillRect(30, 38, 280, 150);
        c.fillStyle = GEL.board; c.fillRect(42, 50, 256, 126);
        c.fillStyle = GEL.chalk; c.font = '600 28px Georgia, "Times New Roman", serif'; c.textBaseline = 'middle';
        c.fillText('x² + 3x = 10', 62, 88); c.fillText('x = 2', 62, 142);
        c.strokeStyle = GEL.chalk; c.lineWidth = 2.5; c.beginPath(); c.ellipse(96, 142, 44, 22, 0, 0, Math.PI * 2); c.stroke();
        c.fillStyle = INK;
      });
      // desk and chair (standing on the floor)
      c.fillRect(455, 436, 120, 12); c.fillRect(462, 448, 10, 100); c.fillRect(560, 448, 10, 100);
      c.fillRect(590, 452, 70, 12); c.fillRect(648, 352, 12, 196); c.fillRect(596, 464, 9, 84);
      // student (sitting, facing the board)
      var paperOn = K(p, [0, 0, 0, 1]);
      var sa1 = K(p, [1.15, 3.05, 1.15, 2.55]), sa2 = K(p, [0.5, 0.05 + Math.sin(t * 8) * 0.18 * on(p, 1, 0.5), 0.5, 0.3]);
      S.hang(c, 612, 255, 1, function () {
        person(c, {
          x: 615, y: 446, f: -1, hair: 'short', legs: [1.5, -1.5, 1.6, -1.6], smile: p > 2.5,
          armF: [sa1, sa2],
          armB: [K(p, [1.0, 0.95, 1.0, 2.75]), K(p, [0.55, 0.55, 0.55, 0.2])],
          propF: function (cc) {
            if (paperOn < 0.05) return;
            cc.save(); cc.rotate(sa1 + sa2); cc.translate(-4, -40); cc.scale(paperOn, paperOn); cc.rotate(-0.12);
            cc.fillStyle = GEL.paper; cc.fillRect(-36, -50, 72, 92);
            cc.fillStyle = INK; for (var i = 0; i < 4; i++) cc.fillRect(-28, -36 + i * 11, 36 - (i % 2) * 12, 2.5);
            cc.strokeStyle = GEL.red; cc.lineWidth = 3.5; cc.beginPath(); cc.arc(-8, 18, 18, 0, Math.PI * 2); cc.stroke();
            cc.scale(-1, 1);
            cc.fillStyle = GEL.red; cc.font = '800 21px Archivo, Arial, sans-serif'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText('10', 8, 19);
            cc.restore(); cc.fillStyle = INK;
          }
        });
      });
      // teacher: turns around (puppets flip) and walks to the student
      var tf = p < 0.5 ? -1 : 1;
      var tx = K(p, [250, 270, 395, 330]);
      S.hang(c, tx, 222, 2, function () {
        var clap = on(p, 3, 0.5) * Math.abs(Math.sin(t * 7)) * 0.35;
        person(c, {
          x: tx, y: 395, f: tf, hair: 'bun', skirt: 1, smile: p > 2.5,
          armF: [K(p, [1.75, 0.15, 1.3, 1.25 + clap]), K(p, [0.25, 0.2, 0.15, 0.7])],
          armB: [K(p, [0.1, 0.1, 0.2, 1.25 - clap]), K(p, [0.2, 0.2, 0.3, 0.75])]
        });
      });
      // question bubble, light bulb, confetti
      var q = on(p, 1, 0.55);
      if (q > 0.02) S.hang(c, 640, 120, 3, function () {
        c.save(); c.globalAlpha = q; c.translate(640, 150); c.scale(0.8 + 0.2 * q, 0.8 + 0.2 * q);
        c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 34, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(-8, 28); c.lineTo(-22, 50); c.lineTo(8, 32); c.fill();
        cut(c, function (cc) { cc.font = '800 42px Archivo, Arial, sans-serif'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText('?', 0, 2); });
        c.restore(); c.fillStyle = INK;
      });
      var bulb = on(p, 2, 0.55);
      if (bulb > 0.02) S.hang(c, 640, 110, 4, function () {
        c.save(); c.globalAlpha = bulb; c.translate(640, 150);
        c.fillStyle = GEL.yellow; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
        c.fillStyle = INK; c.fillRect(-12, 22, 24, 16); c.fillRect(-9, 38, 18, 6);
        for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 5 - Math.PI / 2 - Math.PI / 2.5 + Math.sin(t * 3) * 0.05); c.fillRect(-2, -52, 4, 14); c.restore(); }
        c.restore(); c.fillStyle = INK;
      });
      var conf = on(p, 3, 0.6);
      if (conf > 0.02) {
        var cols = [GEL.red, GEL.yellow, GEL.blue, GEL.green, INK];
        c.save(); c.globalAlpha = conf;
        for (var k = 0; k < 26; k++) {
          var ph = (t * 0.25 + k / 26) % 1, x = 330 + (k * 53) % 420, y = 20 + ph * 520;
          c.save(); c.translate(x + Math.sin(ph * 8 + k) * 14, y); c.rotate(ph * 10 + k); c.fillStyle = cols[k % cols.length]; c.fillRect(-7, -3, 14, 6); c.restore();
        }
        c.restore(); c.fillStyle = INK;
      }
    }
  };

  // ---- piezas compartidas por las historias de negocios
  function phone(cc, a) { cc.save(); cc.globalAlpha = a == null ? 1 : a; cc.rotate(-0.2); rrect(cc, -9, -8, 18, 32, 4); cc.fill(); cut(cc, function (k) { k.fillRect(-6, -4, 12, 22); }); cc.restore(); }
  function sparkle(c, a, list, t) { if (a < 0.02) return; c.save(); c.globalAlpha = a; c.fillStyle = GEL.yellow; list.forEach(function (q, i) { star(c, q[0], q[1], q[2] * (0.85 + Math.sin(t * 3 + i * 1.7) * 0.15), t * 0.6 + i); }); c.restore(); c.fillStyle = INK; }

  // 5. home car wash: books → they drive over → wash → like new
  STORIES.lavadero = {
    labels: { es: ['Reserva', 'Van a su casa', 'Lavado', 'Como nuevo'], en: ['Books', 'They drive over', 'Wash', 'Like new'] },
    draw: function (c, p, t, S) {
      var L = S.lang, gy = 548, cx = 376;
      var dirt = K(p, [1, 1, 0.3, 0]), foam = on(p, 2, 0.75), shine = on(p, 3, 0.6);
      c.fillStyle = INK;
      // house sign: the job is done at the customer's place
      S.hang(c, 668, 40, 0, function () {
        c.save(); c.translate(668, 40); c.scale(0.8, 0.8); c.translate(-660, -58);
        c.fillStyle = INK; c.beginPath(); c.moveTo(566, 128); c.lineTo(660, 58); c.lineTo(694, 83); c.lineTo(694, 62); c.lineTo(716, 62); c.lineTo(716, 100); c.lineTo(754, 128); c.closePath(); c.fill();
        c.fillRect(586, 124, 148, 88);
        cut(c, function (cc) { cc.fillRect(604, 140, 38, 32); cc.fillRect(678, 140, 38, 32); });
        c.fillStyle = GEL.yellow; c.fillRect(604, 140, 38, 32); c.fillRect(678, 140, 38, 32);
        c.fillStyle = INK; c.fillRect(621, 138, 4, 36); c.fillRect(695, 138, 4, 36);
        cut(c, function (cc) { rrect(cc, 648, 156, 24, 58, 3); cc.fill(); });
        c.restore();
      });
      // the car, a tall hatchback seen from the side
      S.hang(c, cx, gy - 172, 1, function () {
        c.save(); c.translate(cx, gy); c.fillStyle = INK;
        c.beginPath();
        c.moveTo(-158, -36); c.lineTo(-158, -92); c.quadraticCurveTo(-157, -104, -146, -110); c.lineTo(-128, -160); c.quadraticCurveTo(-122, -172, -106, -172);
        c.lineTo(30, -172); c.quadraticCurveTo(48, -172, 60, -160); c.lineTo(98, -114); c.lineTo(148, -102); c.quadraticCurveTo(166, -97, 166, -76); c.lineTo(166, -42);
        c.quadraticCurveTo(166, -30, 152, -30); c.lineTo(138, -30); c.arc(102, -30, 36, 0, Math.PI, true); c.lineTo(-60, -30); c.arc(-96, -30, 36, 0, Math.PI, true); c.lineTo(-146, -30); c.quadraticCurveTo(-158, -30, -158, -36); c.closePath(); c.fill();
        cut(c, function (cc) {
          cc.beginPath(); cc.moveTo(-110, -158); cc.lineTo(-42, -158); cc.lineTo(-42, -116); cc.lineTo(-126, -116); cc.closePath(); cc.fill();
          cc.beginPath(); cc.moveTo(-32, -158); cc.lineTo(28, -158); cc.quadraticCurveTo(38, -158, 46, -150); cc.lineTo(76, -116); cc.lineTo(-32, -116); cc.closePath(); cc.fill();
          cc.beginPath(); cc.ellipse(154, -80, 7, 9, 0, 0, Math.PI * 2); cc.fill(); cc.fillRect(-20, -98, 20, 4); cc.fillRect(-92, -98, 20, 4);
        });
        if (shine > 0.02) { c.save(); c.globalAlpha = shine; c.fillStyle = GEL.yellow; c.beginPath(); c.ellipse(154, -80, 7, 9, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
        // mud, until it gets washed
        if (dirt > 0.02) {
          c.save(); c.globalAlpha = dirt; c.fillStyle = '#a57b45';
          [[-138, -56, 17, 10], [-116, -72, 9, 7], [-40, -52, 20, 9], [-14, -66, 9, 6], [26, -46, 24, 11], [48, -64, 8, 6], [146, -52, 12, 9], [-60, -88, 7, 5], [84, -92, 10, 6]].forEach(function (d, i) { c.beginPath(); c.ellipse(d[0], d[1], d[2], d[3], i * 0.4, 0, Math.PI * 2); c.fill(); });
          c.restore();
        }
        c.fillStyle = INK; wheel(c, -96, -30, 30, 0.4); wheel(c, 102, -30, 30, 0.9);
        // foam on the roof and the bonnet
        if (foam > 0.02) {
          c.save(); c.globalAlpha = Math.min(1, foam * 1.4);
          for (var i = 0; i < 26; i++) {
            var x = -140 + i * 11.6, top = x < -118 ? -140 : x < 40 ? -174 : x < 98 ? -174 + (x - 40) * 1.02 : -110, r = (9 + (i * 7) % 9) * (0.6 + 0.4 * foam);
            c.fillStyle = i % 3 ? '#cfdefb' : '#a9c3f5'; c.beginPath(); c.arc(x, top + 4 + Math.sin(t * 2 + i) * 1.5, r, 0, Math.PI * 2); c.fill();
          }
          for (var j = 0; j < 9; j++) { c.fillStyle = j % 2 ? '#cfdefb' : '#a9c3f5'; c.beginPath(); c.arc(-130 + j * 33, -62 + (j % 3) * 9, 9 + (j * 5) % 7, 0, Math.PI * 2); c.fill(); }
          c.restore();
        }
        c.restore(); c.fillStyle = INK;
      });
      // van: comes in, leaves the washer and pulls back
      var vx = K(p, [1010, 672, 1040, 1040]);
      if (vx < 1000) {
        c.save(); c.translate(vx, gy); c.fillStyle = INK;
        c.beginPath(); c.moveTo(-118, -34); c.lineTo(-118, -76); c.quadraticCurveTo(-116, -88, -104, -92); c.lineTo(-86, -132); c.quadraticCurveTo(-80, -142, -66, -142); c.lineTo(108, -142); c.quadraticCurveTo(118, -142, 118, -132); c.lineTo(118, -34); c.quadraticCurveTo(118, -28, 110, -28); c.lineTo(-110, -28); c.quadraticCurveTo(-118, -28, -118, -34); c.closePath(); c.fill();
        cut(c, function (cc) { cc.beginPath(); cc.moveTo(-76, -130); cc.lineTo(-42, -130); cc.lineTo(-42, -96); cc.lineTo(-92, -96); cc.closePath(); cc.fill(); });
        c.fillStyle = '#8fb0ff'; c.beginPath(); c.moveTo(40, -128); c.bezierCurveTo(62, -100, 66, -92, 66, -80); c.arc(40, -80, 26, 0, Math.PI); c.bezierCurveTo(14, -92, 18, -100, 40, -128); c.fill();
        c.fillStyle = INK; wheel(c, -72, -25, 25, vx / 25); wheel(c, 74, -25, 25, vx / 25);
        c.restore();
      }
      // washer with the pressure lance
      var wx = K(p, [1010, 1010, 662, 680]), aim = Math.sin(t * 1.7) * 0.07 * on(p, 2, 0.6);
      var a1 = K(p, [1.15, 1.15, 1.15, 0.12]) + aim, a2 = K(p, [0.3, 0.3, 0.3, 0.25]);
      if (wx < 1000) {
        var ex = wx - (6 + Math.sin(a1) * 62 + Math.sin(a1 + a2) * 128), ey = 306 + Math.cos(a1) * 62 + Math.cos(a1 + a2) * 128;
        var jet = on(p, 2, 0.45);
        if (jet > 0.02) {
          c.save(); c.globalAlpha = jet * 0.9; c.strokeStyle = '#6f97f0'; c.lineCap = 'round';
          for (var q = 0; q < 9; q++) { var ph = (t * 2.2 + q / 9) % 1, sp = (q - 4) * 9; c.lineWidth = 4 - ph * 2; c.beginPath(); c.moveTo(ex - ph * 70, ey + ph * (46 + sp)); c.lineTo(ex - ph * 70 - 16, ey + ph * (46 + sp) + 12 + sp * 0.12); c.stroke(); }
          c.restore();
        }
        S.hang(c, wx, 225, 2, function () {
          person(c, { x: wx, y: 395, f: -1, hair: 'cap', smile: p > 2.4, armF: [a1, a2], armB: [K(p, [0.9, 0.9, 0.9, 2.7]), K(p, [0.7, 0.7, 0.7, 0.3])],
            propF: function (cc) { var k = K(p, [1, 1, 1, 0]); if (k < 0.05) return; cc.save(); cc.scale(k, k); cc.fillRect(-3.5, 4, 7, 72); cc.fillRect(-7, 2, 14, 16); cc.fillRect(-6, 70, 12, 10); cc.restore(); } });
        });
      }
      // customer
      S.hang(c, 130, 225, 3, function () {
        person(c, { x: 130, y: 395, f: 1, hair: 'bun', skirt: 1, smile: p > 2.4 || p < 0.6,
          armF: [K(p, [1.2, 0.5, 0.2, 2.65]), K(p, [1.2, 1.1, 0.3, 0.3])], armB: [K(p, [0.1, 0.1, 0.1, 2.5]), 0.25],
          propF: function (cc) { var a = on(p, 0, 0.9) + on(p, 1, 0.6); if (a > 0.05) phone(cc, Math.min(1, a)); } });
      });
      // bubbles
      if (foam > 0.05) { c.save(); c.strokeStyle = '#6f97f0'; c.lineWidth = 2.5; for (var b = 0; b < 9; b++) { var f = (t * 0.22 + b / 9) % 1; c.globalAlpha = foam * (1 - f); c.beginPath(); c.arc(246 + (b * 47) % 280 + Math.sin(t + b) * 10, 372 - f * 210, 5 + (b % 4) * 3, 0, Math.PI * 2); c.stroke(); } c.restore(); }
      sparkle(c, shine, [[238, 356, 15], [328, 340, 10], [446, 350, 17], [542, 416, 12], [226, 462, 9]], t);
      bubble(c, 40, 70, 268, 58, L === 'en' ? 'Mon 28, 10:00 ✓' : 'Lunes 28, 10:00 ✓', null, on(p, 0, 0.6), { square: 1, label: L === 'en' ? 'BOOKING' : 'RESERVA', size: 22 });
      bubble(c, 40, 70, 268, 58, L === 'en' ? 'On our way' : 'Vamos en camino', null, on(p, 1, 0.55), { square: 1, label: L === 'en' ? 'CAR WASH' : 'LAVADERO', size: 22 });
      bubble(c, 226, 74, 278, 54, L === 'en' ? 'Like new! ✓' : '¡Quedó como nuevo! ✓', null, on(p, 3, 0.6), { square: 1, size: 21 });
    }
  };

  // 6. sandwich shop: orders → they make it → delivery → time to eat
  STORIES.sandwich = {
    labels: { es: ['Pide', 'Lo preparan', 'Sale el envío', '¡A comer!'], en: ['Orders', 'They make it', 'On its way', 'Time to eat'] },
    draw: function (c, p, t, S) {
      var L = S.lang, gy = 548;
      c.fillStyle = INK;
      var off = K(p, [0, 0, 560, 560]); // the kitchen slides away when the order leaves
      // counter
      if (off < 540) {
        c.fillRect(352 + off, 440, 250, 14); c.fillRect(366 + off, 454, 222, 94);
        cut(c, function (cc) { cc.fillRect(380 + off, 468, 194, 5); cc.fillRect(380 + off, 530, 194, 5); });
        // the layers come down one by one
        var gap = K(p, [30, 0, 0, 0]), y = 440, BREAD = '#f3e4c4';
        [[BREAD, 20, 0], ['#e99a9f', 11, 1], [BREAD, 13, 2], [GEL.yellow, 10, 3], ['#5aa964', 9, 4], [BREAD, 20, 5]].forEach(function (l, i) {
          y -= l[1]; var yy = y - gap * (i + 0.4), wide = l[2] === 1 ? 5 : 0;
          S.hang(c, 477 + off + (i % 2 ? 58 : -58), yy + 2, i % 3, function () {
            c.fillStyle = l[0];
            if (l[2] === 4) { c.beginPath(); c.moveTo(392 + off, yy + 1); for (var x = 392; x <= 545; x += 17) c.quadraticCurveTo(x + 8.5 + off, yy + 15, x + 17 + off, yy + 2); c.lineTo(562 + off, yy - 1); c.lineTo(392 + off, yy - 1); c.fill(); c.fillRect(394 + off, yy, 166, 7); }
            else { rrect(c, 396 - wide + off, yy, 164 + wide * 2, l[1], l[0] === BREAD ? 5 : 3); c.fill(); }
          });
        });
        c.fillStyle = INK;
      }
      // the cook
      var kx = 690 + off;
      if (kx < 1100) S.hang(c, kx, 225, 4, function () {
        person(c, { x: kx, y: 395, f: -1, hair: 'cap', smile: p > 0.6, armF: [K(p, [0.35, 1.35 + Math.sin(t * 5) * 0.08, 0.6, 0.6]), K(p, [0.4, 0.45, 0.4, 0.4])], armB: [K(p, [0.2, 1.05 - Math.sin(t * 5) * 0.08, 0.3, 0.3]), K(p, [0.3, 0.6, 0.3, 0.3])] });
      });
      // passing neighbourhood while it is on the road
      var ride = on(p, 2, 0.7);
      if (ride > 0.02) {
        c.save(); c.globalAlpha = ride;
        for (var h = 0; h < 4; h++) {
          var hx = ((h * 270 + t * 120) % 1080) - 140, hh = 70 + (h * 37) % 50;
          c.fillStyle = 'rgba(21,21,21,.42)'; c.fillRect(hx, 330 - hh, 110, hh + 60); c.beginPath(); c.moveTo(hx - 12, 332 - hh); c.lineTo(hx + 55, 290 - hh); c.lineTo(hx + 122, 332 - hh); c.fill();
          cut(c, function (cc) { cc.fillRect(hx + 18, 350 - hh, 24, 22); cc.fillRect(hx + 66, 350 - hh, 24, 22); });
        }
        c.fillStyle = INK; for (var d = 0; d < 7; d++) c.fillRect(((d * 140 + t * 260) % 980) - 100, 566, 74, 5);
        c.restore(); c.fillStyle = INK;
      }
      // scooter with the box
      var mx = K(p, [1080, 1080, 430, 520]);
      if (mx < 1050) {
        var bump = Math.sin(t * 16) * 1.6 * on(p, 2, 0.5);
        c.save(); c.translate(mx, gy + bump);
        c.fillStyle = INK;
        c.beginPath(); c.moveTo(-70, -34); c.lineTo(-48, -40); c.lineTo(22, -40); c.quadraticCurveTo(36, -88, 74, -88); c.lineTo(98, -86); c.quadraticCurveTo(108, -54, 88, -38); c.lineTo(40, -26); c.lineTo(-44, -26); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-70, -30); c.lineTo(-86, -118); c.lineTo(-74, -122); c.lineTo(-48, -36); c.closePath(); c.fill();
        c.save(); c.translate(-80, -120); c.rotate(-0.25); rrect(c, -8, -8, 40, 9, 4); c.fill(); c.restore();
        c.save(); c.globalAlpha = 0.95; c.fillStyle = GEL.yellow; c.beginPath(); c.arc(-88, -96, 9, 0, Math.PI * 2); c.fill(); c.restore();
        c.fillStyle = INK; rrect(c, 66, -166, 88, 80, 7); c.fill();
        cut(c, function (cc) { cc.beginPath(); cc.moveTo(82, -108); cc.lineTo(138, -108); cc.lineTo(138, -152); cc.closePath(); cc.fill(); });
        [['#f3e4c4', 0], ['#e99a9f', 1], [GEL.yellow, 2], ['#f3e4c4', 3]].forEach(function (l) { c.save(); c.beginPath(); c.moveTo(82, -108); c.lineTo(138, -108); c.lineTo(138, -152); c.closePath(); c.clip(); c.fillStyle = l[0]; c.fillRect(80, -119 - l[1] * 11, 60, 11); c.restore(); });
        c.fillStyle = INK; var spin = -t * 9 * on(p, 2, 0.6) + mx / 26; wheel(c, -78, -25, 25, spin); wheel(c, 82, -25, 25, spin);
        c.restore();
        person(c, { x: mx + 26, y: gy - 104 + bump, f: -1, hair: 'short', legs: [1.35, -1.25, 1.5, -1.45], smile: p > 2.5, lean: 0.04, armF: [K(p, [1.2, 1.2, 1.2, 2.3]), K(p, [0.25, 0.25, 0.25, 0.3])], armB: [1.1, 0.3] });
        // helmet
        c.save(); c.translate(mx + 26, gy - 104 + bump); c.fillStyle = INK; c.beginPath(); c.arc(-1, -150, 35, Math.PI * 0.86, Math.PI * 2.2); c.closePath(); c.fill();
        cut(c, function (cc) { cc.lineWidth = 3; cc.beginPath(); cc.arc(-1, -150, 27, Math.PI * 1.08, Math.PI * 1.72); cc.stroke(); }); c.restore(); c.fillStyle = INK;
      }
      // customer: orders at home, then receives it
      var ux = K(p, [150, 150, -170, 190]), ua = K(p, [1.2, 0.6, 1.2, 1.35]), ub = K(p, [1.2, 1.2, 0.8, 0.8]);
      if (ux > -140) S.hang(c, ux, 225, 5, function () {
        person(c, { x: ux, y: 395, f: 1, hair: 'short', smile: p > 2.4 || p < 0.6, armF: [ua, ub], armB: [K(p, [0.1, 0.1, 0.1, 2.6]), 0.3],
          propF: function (cc) {
            var a = on(p, 0, 0.9) + on(p, 1, 0.7), s = on(p, 3, 0.6);
            if (a > 0.05 && p < 1.8) phone(cc, Math.min(1, a));
            if (s > 0.05) { cc.save(); cc.rotate(ua + ub); cc.translate(4, 6); cc.scale(s, s); cc.beginPath(); cc.moveTo(-36, 0); cc.lineTo(38, 0); cc.lineTo(38, -60); cc.closePath(); cc.clip(); ['#f3e4c4', '#e99a9f', GEL.yellow, '#5aa964', '#f3e4c4'].forEach(function (l, i) { cc.fillStyle = l; cc.fillRect(-38, -12 - i * 12, 78, 12.5); }); cc.restore(); cc.fillStyle = INK; }
          } });
      });
      bubble(c, 40, 70, 292, 58, L === 'en' ? '1 dozen + ½ dozen ✓' : '1 docena + ½ docena ✓', null, on(p, 0, 0.6), { square: 1, label: L === 'en' ? 'ORDER #4' : 'PEDIDO #4', size: 22 });
      bubble(c, 40, 70, 270, 58, L === 'en' ? 'Being made' : 'En preparación', null, on(p, 1, 0.55), { square: 1, label: L === 'en' ? 'ORDER #4' : 'PEDIDO #4', size: 22 });
      bubble(c, 40, 70, 250, 58, L === 'en' ? 'On its way' : 'En camino', null, on(p, 2, 0.55), { square: 1, label: L === 'en' ? 'ORDER #4' : 'PEDIDO #4', size: 22 });
      bubble(c, 40, 70, 250, 58, L === 'en' ? 'Delivered ✓' : 'Entregado ✓', null, on(p, 3, 0.6), { square: 1, label: L === 'en' ? 'ORDER #4' : 'PEDIDO #4', size: 22 });
      sparkle(c, on(p, 3, 0.55), [[330, 236, 13], [372, 296, 9], [318, 352, 8]], t);
    }
  };

  // 7. café: scans the QR → orders → served → pays
  STORIES.cafe = {
    labels: { es: ['Escanea el QR', 'Pide', 'Llega a la mesa', 'Paga y listo'], en: ['Scans the QR', 'Orders', 'Served', 'Pays, all set'] },
    draw: function (c, p, t, S) {
      var L = S.lang, gy = 548, tx = 330, ty = 436;
      c.fillStyle = INK;
      // pendant lamp and its light
      c.save(); var g = c.createLinearGradient(0, 128, 0, 430); g.addColorStop(0, 'rgba(242,193,78,.42)'); g.addColorStop(1, 'rgba(242,193,78,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(tx - 46, 128); c.lineTo(tx + 46, 128); c.lineTo(tx + 168, 430); c.lineTo(tx - 168, 430); c.closePath(); c.fill(); c.restore();
      S.hang(c, tx, 66, 0, function () { c.fillStyle = INK; c.beginPath(); c.moveTo(tx - 12, 66); c.lineTo(tx + 12, 66); c.quadraticCurveTo(tx + 26, 104, tx + 62, 126); c.lineTo(tx - 62, 126); c.quadraticCurveTo(tx - 26, 104, tx - 12, 66); c.closePath(); c.fill(); c.fillStyle = GEL.yellow; c.beginPath(); c.arc(tx, 128, 13, 0, Math.PI); c.fill(); c.fillStyle = INK; });
      // chair, table
      c.fillRect(96, 452, 78, 12); c.fillRect(92, 346, 12, 202); c.fillRect(160, 464, 10, 84);
      c.beginPath(); c.ellipse(tx, ty, 118, 9, 0, 0, Math.PI * 2); c.fill(); c.fillRect(tx - 7, ty, 14, 104); c.beginPath(); c.ellipse(tx, gy - 2, 56, 8, 0, Math.PI, Math.PI * 2); c.fill();
      // QR card on the table, big while it is being scanned
      var qs = K(p, [1.45, 1, 0.8, 0.8]), qx = K(p, [tx + 8, tx + 40, tx + 78, tx + 78]);
      c.save(); c.translate(qx, ty - 6); c.scale(qs, qs);
      c.fillStyle = INK; rrect(c, -37, -80, 74, 80, 5); c.fill(); c.fillStyle = GEL.paper; c.fillRect(-31, -74, 62, 62); c.fillStyle = INK;
      var QR = ['1110111', '1010101', '1110111', '0001000', '1101011', '1010100', '1110111'];
      QR.forEach(function (r, i) { for (var k = 0; k < 7; k++) if (r.charAt(k) === '1') c.fillRect(-28 + k * 8, -71 + i * 8, 8.2, 8.2); });
      c.restore();
      // scan beam
      var scan = on(p, 0, 0.5);
      if (scan > 0.03) { c.save(); c.globalAlpha = scan * 0.45; c.fillStyle = GEL.blue; c.beginPath(); c.moveTo(247, 306); c.lineTo(qx - 48, ty - 116); c.lineTo(qx - 48, ty - 14); c.closePath(); c.fill(); c.globalAlpha = scan; c.fillRect(qx - 48, ty - 62 + Math.sin(t * 3) * 44, 96, 4); c.restore(); c.fillStyle = INK; }
      // customer, sitting
      S.hang(c, 134, 255, 1, function () {
        person(c, { x: 134, y: 446, f: 1, hair: 'curly', curl: 0.55, legs: [1.5, -1.5, 1.6, -1.6], smile: p > 1.5, tilt: K(p, [-0.05, -0.12, 0.02, 0.02]),
          armF: [K(p, [1.45, 1.25, 1.1, 1.35]), K(p, [0.35, 0.85, 0.6, 0.6])], armB: [K(p, [0.9, 1.0, 1.0, 0.9]), K(p, [0.6, 0.9, 0.5, 0.6])],
          propF: function (cc) { var a = 1 - clamp((p - 1.5) * 2, 0, 1); if (a > 0.05) phone(cc, a); } });
      });
      // cup, croissants: on the tray, then on the table
      function cup(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, 30, 5, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = GEL.paper; c.beginPath(); c.moveTo(-19, -30); c.lineTo(19, -30); c.quadraticCurveTo(18, -4, 6, -3); c.lineTo(-6, -3); c.quadraticCurveTo(-18, -4, -19, -30); c.fill(); c.lineWidth = 5; c.strokeStyle = GEL.paper; c.beginPath(); c.arc(21, -19, 8, -Math.PI * 0.5, Math.PI * 0.5); c.stroke(); c.fillStyle = '#7a4a26'; c.beginPath(); c.ellipse(0, -30, 18, 4, 0, 0, Math.PI * 2); c.fill(); c.restore(); c.fillStyle = INK; }
      function croissant(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#d68f3c'; c.beginPath(); c.moveTo(-28, 0); c.quadraticCurveTo(-26, -26, 0, -28); c.quadraticCurveTo(26, -26, 28, 0); c.quadraticCurveTo(14, -13, 0, -13); c.quadraticCurveTo(-14, -13, -28, 0); c.fill(); c.strokeStyle = '#9a5f20'; c.lineWidth = 2.4; [-13, 0, 13].forEach(function (q) { c.beginPath(); c.moveTo(q * 1.25, -25 + Math.abs(q) * 0.5); c.lineTo(q * 0.85, -14 + Math.abs(q) * 0.14); c.stroke(); }); c.restore(); c.fillStyle = INK; }
      function steam(x, y, a) { c.save(); c.globalAlpha = a * 0.5; c.strokeStyle = INK; c.lineWidth = 3.5; c.lineCap = 'round'; [-8, 6].forEach(function (d, i) { c.beginPath(); for (var k = 0; k <= 12; k++) { var yy = y - k * 5, xx = x + d + Math.sin(k * 0.7 + t * 2.4 + i) * 5; if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke(); }); c.restore(); }
      // waiter
      var wx = K(p, [690, 680, 548, 660]);
      var a1 = K(p, [0.25, 1.05, 1.9, 0.2]), a2 = K(p, [0.35, 1.0, 0.35, 0.3]), tray = on(p, 2, 0.62);
      S.hang(c, wx, 222, 3, function () {
        person(c, { x: wx, y: 395, f: -1, hair: 'bun', smile: p > 1.5, armF: [a1, a2], armB: [K(p, [0.1, 0.7, 0.15, 2.2]), K(p, [0.2, 1.1, 0.3, 0.5])],
          propF: function (cc) { var k = on(p, 1, 0.6); if (k > 0.05) { cc.save(); cc.globalAlpha = k; cc.rotate(-1.4); rrect(cc, -24, -8, 48, 34, 4); cc.fill(); cc.fillStyle = GEL.red; cc.fillRect(-18, -2, 36, 22); cc.restore(); cc.fillStyle = INK; } } });
      });
      if (tray > 0.03) {
        var hx = wx - (6 + Math.sin(a1) * 62 + Math.sin(a1 + a2) * 64), hy = 306 + Math.cos(a1) * 62 + Math.cos(a1 + a2) * 64;
        c.save(); c.globalAlpha = tray; c.fillStyle = INK; rrect(c, hx - 74, hy - 6, 132, 8, 4); c.fill(); cup(hx - 42, hy - 7, 1); croissant(hx + 14, hy - 7, 1.05); steam(hx - 42, hy - 46, tray); c.restore();
      }
      var on3 = clamp((p - 2.35) * 2.2, 0, 1);
      if (on3 > 0.02) { c.save(); c.globalAlpha = on3; cup(tx - 52, ty - 7, 1.05); croissant(tx + 12, ty - 7, 1.1); steam(tx - 52, ty - 48, on3); c.restore(); }
      // messages
      bubble(c, 20, 70, 220, 46, L === 'en' ? 'You are at table 4' : 'Estás en la mesa 4', null, on(p, 0, 0.55), { size: 20 });
      bubble(c, 16, 70, 238, 58, L === 'en' ? '1 latte, 1 croissant ✓' : '1 café, 1 medialuna ✓', null, on(p, 1, 0.6), { square: 1, label: L === 'en' ? 'MY ORDER' : 'MI PEDIDO', size: 19 });
      bubble(c, 540, 70, 232, 58, L === 'en' ? 'New order!' : '¡Pedido nuevo!', null, on(p, 1, 0.6), { square: 1, label: L === 'en' ? 'TABLE 4' : 'MESA 4', size: 22, fill: GEL.red });
      bubble(c, 540, 70, 232, 58, L === 'en' ? 'Served ✓' : 'Entregado ✓', null, on(p, 2, 0.55), { square: 1, label: L === 'en' ? 'TABLE 4' : 'MESA 4', size: 22 });
      bubble(c, 540, 70, 232, 58, L === 'en' ? 'Paid ✓' : 'Cuenta pagada ✓', null, on(p, 3, 0.6), { square: 1, label: L === 'en' ? 'TABLE 4' : 'MESA 4', size: 21, fill: GEL.green });
    }
  };

  // 8. hair salon: books → colour → blow-dry → done
  STORIES.salon = {
    labels: { es: ['Pide su turno', 'Color', 'Secado', '¡Lista!'], en: ['Books', 'Colour', 'Blow-dry', 'Done!'] },
    draw: function (c, p, t, S) {
      var L = S.lang, gy = 548, PINK = '#d4148c';
      c.fillStyle = INK;
      // mirror with bulbs
      var lit = K(p, [0.35, 0.6, 0.8, 1]);
      S.hang(c, 130, 92, 0, function () {
        c.fillStyle = INK; rrect(c, 40, 92, 180, 214, 26); c.fill(); cut(c, function (cc) { rrect(cc, 64, 116, 132, 166, 14); cc.fill(); });
        for (var i = 0; i < 5; i++) { [[52, 126 + i * 36], [208, 126 + i * 36]].forEach(function (q) { c.save(); c.globalAlpha = lit * (0.85 + Math.sin(t * 2 + i) * 0.15); c.fillStyle = GEL.yellow; c.beginPath(); c.arc(q[0], q[1], 7.5, 0, Math.PI * 2); c.fill(); c.restore(); }); }
        c.fillStyle = INK;
      });
      // shelf with bottles
      c.fillRect(44, 402, 172, 10); c.fillRect(56, 412, 8, 136); c.fillRect(196, 412, 8, 136);
      [[70, 46, INK], [104, 60, PINK], [138, 40, INK], [168, 54, GEL.blue]].forEach(function (b) { c.fillStyle = b[2]; rrect(c, b[0], 402 - b[1], 24, b[1], 5); c.fill(); c.fillRect(b[0] + 8, 402 - b[1] - 11, 8, 12); }); c.fillStyle = INK;
      // chair (comes up from below when she sits down)
      var sit = K(p, [0, 1, 1, 0]), px = K(p, [360, 400, 400, 372]), py = K(p, [395, 430, 430, 395]), chy = K(p, [262, 0, 0, 262]);
      if (chy < 255) { c.fillRect(350, 540 + chy, 100, 10); c.fillRect(392, 470 + chy, 16, 72); c.fillRect(354, 430 + chy, 100, 26); c.fillRect(348, 352 + chy, 18, 98); c.fillRect(396, 495 + chy, 80, 9); }
      // client; her hair takes the colour from the roots down
      var col = K(p, [0, 0.55, 1, 1]), flow = on(p, 2, 0.7), style = K(p, [0, 0, 0.4, 1]);
      function hair(cc, k) {
        var w = Math.sin(t * 9) * 5 * flow, f = flow;
        cc.beginPath(); cc.moveTo(21, -168); cc.quadraticCurveTo(6, -192 - style * 5, -16, -184 - style * 4); cc.quadraticCurveTo(-42, -174, -40, -140);
        cc.bezierCurveTo(-42 - f * 26, -112, -58 - f * 74 - style * 8, -100 - f * 24 + w, -52 - f * 118 - style * 14, -46 - f * 62 + w);
        cc.quadraticCurveTo(-40 - f * 92, -38 - f * 40 - w, -22 - f * 78, -50 - f * 32 + w * 0.6); cc.quadraticCurveTo(-18 - f * 60, -62 - f * 22, -8 - f * 40, -58 - f * 26 + w * 0.4);
        cc.bezierCurveTo(-8 - f * 12, -86, -6, -104, -3, -122); cc.quadraticCurveTo(-7, -142, 3, -156); cc.quadraticCurveTo(12, -163, 21, -168); cc.closePath();
        if (k) cc.fill();
      }
      function strands(cc) { // loose locks while the dryer is on
        if (flow < 0.05) return;
        for (var i = 0; i < 4; i++) { var w = Math.sin(t * 9 + i * 1.4) * 9 * flow, x0 = -44 - flow * (26 + i * 14), y0 = -94 + flow * (i * 9 - 18), len = (70 + (i * 23) % 40) * flow; cc.beginPath(); cc.moveTo(x0, y0 - 8); cc.quadraticCurveTo(x0 - len * 0.6, y0 - 22 + w, x0 - len, y0 - 4 + w * 1.4); cc.quadraticCurveTo(x0 - len * 0.5, y0 - 4 + w * 0.6, x0 + 4, y0 + 9); cc.closePath(); cc.fill(); }
      }
      S.hang(c, px, py - 176, 1, function () {
        c.save(); c.translate(px, py); c.fillStyle = INK; hair(c, 1); c.restore();
        person(c, { x: px, y: py, f: 1, cape: sit > 0.55 ? 1 : 0, noArms: sit > 0.55 ? 1 : 0, skirt: sit > 0.55 ? 0 : 1, legs: [1.5 * sit + 0.02, -1.5 * sit, 1.6 * sit - 0.04, -1.6 * sit], smile: p > 2.3 || p < 0.6,
          armF: [K(p, [1.2, 0.6, 0.6, 0.75]), K(p, [1.2, 0.6, 0.6, 1.5])], armB: [K(p, [0.1, 0.1, 0.1, -0.5]), K(p, [0.2, 0.2, 0.2, 1.5])],
          propF: function (cc) { var a = on(p, 0, 0.6); if (a > 0.05) phone(cc, a); } });
        if (col > 0.01) {
          c.save(); c.translate(px, py); c.fillStyle = PINK; if (col > 0.95) strands(c);
          c.beginPath(); c.rect(-260, -210, 330, 164 * col + 14); c.clip(); hair(c, 0); c.clip(); c.fillRect(-260, -210, 330, 300);
          c.globalAlpha = 0.35; c.strokeStyle = '#ffd3ec'; c.lineWidth = 3; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-6 - i * 9, -182 + i * 5); c.quadraticCurveTo(-34 - i * 4 - flow * 20, -130, -22 - i * 10 - flow * 90, -48 - flow * 50); c.stroke(); }
          c.restore(); c.fillStyle = INK;
        }
      });
      // stylist: brush → dryer → hand mirror
      var sx = K(p, [760, 566, 642, 610]), br = Math.sin(t * 3.4) * 0.16 * on(p, 1, 0.5), dr = Math.sin(t * 1.8) * 0.09 * on(p, 2, 0.5);
      var a1 = K(p, [0.15, 1.8, 1.45, 1.5]) + br + dr, a2 = K(p, [0.3, 0.42, 0.3, 0.75]);
      S.hang(c, sx, 225, 2, function () {
        person(c, { x: sx, y: 395, f: -1, hair: 'short', smile: p > 2.4, armF: [a1, a2], armB: [K(p, [0.1, 1.0, 0.3, 0.2]), K(p, [0.2, 0.95, 0.4, 0.3])],
          propF: function (cc) {
            var b = on(p, 1, 0.62), d = on(p, 2, 0.55), m = on(p, 3, 0.55);
            if (b > 0.05) { cc.save(); cc.globalAlpha = b; cc.fillRect(-3, 4, 6, 34); cc.fillStyle = PINK; rrect(cc, -9, 34, 18, 20, 3); cc.fill(); cc.restore(); }
            if (d > 0.05) { cc.save(); cc.globalAlpha = d; cc.rotate(a1 + a2); rrect(cc, -7, -38, 14, 52, 5); cc.fill(); rrect(cc, -22, -66, 56, 34, 15); cc.fill(); cc.fillRect(30, -58, 20, 18); cut(cc, function (k) { for (var i = 0; i < 3; i++) k.fillRect(-15, -58 + i * 7, 12, 3); }); cc.restore(); }
            if (m > 0.05) { cc.save(); cc.globalAlpha = m; cc.fillRect(-3, 8, 6, 26); cc.beginPath(); cc.ellipse(0, 54, 21, 27, 0, 0, Math.PI * 2); cc.fill(); cut(cc, function (k) { k.beginPath(); k.ellipse(0, 54, 15, 21, 0, 0, Math.PI * 2); k.fill(); }); cc.restore(); }
            cc.fillStyle = INK;
          },
          propB: function (cc) { var b = on(p, 1, 0.62); if (b > 0.05) { cc.save(); cc.globalAlpha = b; cc.rotate(-1.95); cc.fillStyle = INK; cc.beginPath(); cc.arc(0, 8, 24, 0, Math.PI); cc.fill(); cc.fillStyle = PINK; cc.beginPath(); cc.ellipse(0, 8, 20, 5, 0, 0, Math.PI * 2); cc.fill(); cc.restore(); cc.fillStyle = INK; } } });
      });
      // warm air
      if (flow > 0.05) { c.save(); c.globalAlpha = flow * 0.75; c.strokeStyle = GEL.red; c.lineWidth = 3.5; c.lineCap = 'round'; for (var w = 0; w < 4; w++) { var ph = (t * 1.6 + w / 4) % 1; c.beginPath(); var ay = 236 + w * 9 + ph * (w - 1.5) * 9; c.moveTo(468 - ph * 34, ay); c.quadraticCurveTo(460 - ph * 34, ay - 6 + Math.sin(t * 8 + w) * 4, 448 - ph * 34, ay + 1); c.stroke(); } c.restore(); }
      sparkle(c, on(p, 3, 0.55), [[296, 226, 15], [456, 214, 12], [282, 330, 10], [466, 306, 9]], t);
      bubble(c, 420, 74, 262, 58, L === 'en' ? 'Tue 29, 18:30 ✓' : 'Martes 29, 18:30 ✓', null, on(p, 0, 0.6), { square: 1, label: L === 'en' ? 'BOOKING' : 'TURNO', size: 22 });
      bubble(c, 470, 74, 200, 48, L === 'en' ? 'Colouring…' : 'Color…', null, on(p, 1, 0.55), { square: 1, size: 21 });
      bubble(c, 470, 74, 200, 48, L === 'en' ? 'Drying…' : 'Secando…', null, on(p, 2, 0.55), { square: 1, size: 21 });
      bubble(c, 470, 74, 200, 48, L === 'en' ? 'Done! ✓' : '¡Lista! ✓', null, on(p, 3, 0.6), { square: 1, size: 21, fill: PINK });
    }
  };

  // ---------------------------------------------------------------- runtime
  function texture() {
    var tc = document.createElement('canvas'); tc.width = 64; tc.height = 64;
    var x = tc.getContext('2d');
    for (var y = 0; y < 64; y += 3) { x.fillStyle = 'rgba(255,255,255,' + (0.05 + (y % 6 ? 0 : 0.035)) + ')'; x.fillRect(0, y, 64, 1); }
    for (var i = 0; i < 260; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.06) + ')'; x.fillRect(Math.random() * 64, Math.random() * 64, 1, 1); }
    return tc;
  }

  function init(root, kind, getLang, reduced) {
    var story = STORIES[kind];
    var stage = root.querySelector('.pup-stage'), cv = root.querySelector('.pup-canvas');
    if (!story || !stage || !cv || !cv.getContext) return null;
    var ctx = cv.getContext('2d');
    var layer = document.createElement('canvas'), lc = layer.getContext('2d');
    var wall = document.createElement('canvas');
    var pattern = lc.createPattern(texture(), 'repeat');
    var N = story.labels.es.length;
    var hint = root.querySelector('.pup-hint'), live = root.querySelector('[data-live]');
    var steps = root.querySelectorAll('[data-go]'), stepsBar = root.querySelector('.pup-steps');
    var p = 0, target = 0, drag = null, swayV = 0, interacted = false, visible = false, raf = 0, lastDraw = 0, dirty = true;
    // card thumbnails: static, show the story's last scene, no gestures
    var mini = root.classList.contains('pup--mini');
    if (mini) { p = target = N - 1; interacted = true; }
    var dpr = 1, cw = 0, chh = 0, sc = 1, ox = 0, oy = 0;
    var strings = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      var r = stage.getBoundingClientRect();
      cw = Math.max(1, Math.round(r.width * dpr)); chh = Math.max(1, Math.round(r.height * dpr));
      cv.width = layer.width = wall.width = cw; cv.height = layer.height = wall.height = chh;
      sc = Math.min(cw / W, chh / H); ox = (cw - W * sc) / 2; oy = (chh - H * sc) / 2;
      var wc = wall.getContext('2d');
      var g = wc.createRadialGradient(cw * 0.42, chh * 0.34, 10, cw * 0.45, chh * 0.4, Math.max(cw, chh) * 0.8);
      g.addColorStop(0, '#f5f3ef'); g.addColorStop(0.55, '#dcd8d1'); g.addColorStop(1, '#a8a39a');
      wc.fillStyle = g; wc.fillRect(0, 0, cw, chh);
      for (var i = 0; i < 1400; i++) { wc.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.035) + ')'; wc.fillRect(Math.random() * cw, Math.random() * chh, dpr, dpr); }
      dirty = true;
    }

    var api = {
      lang: 'es', labels: story.labels.es,
      hang: function (c, ax, ay, i, fn) {
        var a = reduced ? 0 : Math.sin(performance.now() / 1000 * 1.1 + i * 1.7) * 0.012 + clamp(swayV, -30, 30) * 0.0012 * (i % 2 ? 1 : -1);
        strings.push([ax, ay]);
        c.save(); c.translate(ax, ay); c.rotate(a); c.translate(-ax, -ay); fn(); c.restore();
      }
    };

    function render(now) {
      api.lang = getLang() === 'en' ? 'en' : 'es';
      api.labels = story.labels[api.lang];
      strings = [];
      lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, cw, chh);
      lc.setTransform(sc, 0, 0, sc, ox, oy);
      lc.fillStyle = INK; lc.strokeStyle = INK;
      story.draw(lc, p, now / 1000, api);
      // paper grain on the cut-outs
      lc.setTransform(1, 0, 0, 1, 0, 0);
      lc.globalCompositeOperation = 'source-atop'; lc.globalAlpha = 1; lc.fillStyle = pattern; lc.fillRect(0, 0, cw, chh);
      lc.globalAlpha = 1; lc.globalCompositeOperation = 'source-over';
      // wall, cast shadow (up and to the right, a bit bigger), strings, puppets, clips
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(wall, 0, 0);
      var FAR = 6000, k = 1.07, sx = cw * 0.5 * (1 - k) + 70 * sc, sy = chh * 0.5 * (1 - k) - 42 * sc;
      ctx.save();
      ctx.shadowColor = 'rgba(40,36,30,0.36)'; ctx.shadowBlur = 9 * dpr; ctx.shadowOffsetX = FAR; ctx.shadowOffsetY = 0;
      ctx.setTransform(k, 0, 0, k, sx - FAR, sy);
      ctx.drawImage(layer, 0, 0);
      ctx.restore();
      ctx.setTransform(sc, 0, 0, sc, ox, oy);
      ctx.strokeStyle = 'rgba(40,40,40,0.45)'; ctx.lineWidth = 1.1 / sc * dpr;
      strings.forEach(function (s) { ctx.beginPath(); ctx.moveTo(s[0], -10); ctx.lineTo(s[0], s[1]); ctx.stroke(); });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(layer, 0, 0);
      ctx.setTransform(sc, 0, 0, sc, ox, oy);
      strings.forEach(function (s) {
        ctx.fillStyle = '#1b1b1b'; ctx.fillRect(s[0] - 6, s[1] - 2, 12, 7);
        ctx.strokeStyle = '#c8ccd2'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(s[0] - 4, s[1] - 1); ctx.lineTo(s[0] - 2, s[1] - 9); ctx.lineTo(s[0] + 2, s[1] - 9); ctx.lineTo(s[0] + 4, s[1] - 1); ctx.stroke();
      });
    }

    function sync() {
      var i = Math.round(clamp(target, 0, N - 1));
      steps.forEach(function (b, n) { b.setAttribute('aria-current', n === i ? 'step' : 'false'); b.parentNode.classList.toggle('on', n <= i); });
      if (live) live.textContent = (i + 1) + '/' + N + ': ' + story.labels[getLang() === 'en' ? 'en' : 'es'][i];
      root.querySelectorAll('.pup-prev').forEach(function (b) { b.disabled = i === 0; });
      root.querySelectorAll('.pup-next').forEach(function (b) { b.setAttribute('aria-label', i === N - 1 ? (getLang() === 'en' ? 'Start again' : 'Volver a empezar') : (getLang() === 'en' ? 'Next' : 'Siguiente')); });
    }
    function go(i) {
      target = clamp(i, 0, N - 1);
      if (reduced) p = target;
      touch(); sync(); dirty = true; kick();
    }
    function touch() { if (!interacted) { interacted = true; if (hint) hint.classList.add('gone'); } }

    function loop(now) {
      raf = 0;
      if (!visible) return;
      if (!drag) {
        var d = target - p;
        p = Math.abs(d) < 0.001 ? target : p + d * 0.13;
      }
      swayV *= 0.9;
      if (now - lastDraw > 30 || dirty) { render(now); lastDraw = now; dirty = false; }
      if (stepsBar) stepsBar.style.setProperty('--p', (clamp(p, 0, N - 1) / (N - 1) * 100).toFixed(1) + '%');
      if (!reduced || Math.abs(target - p) > 0.001) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(loop); }

    // swipe / drag
    if (!mini) stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p0: p, lastX: e.clientX, lastT: performance.now(), v: 0, moved: false, axis: e.pointerType === 'mouse' ? 'x' : null };
      if (e.pointerType === 'mouse') { try { stage.setPointerCapture(e.pointerId); } catch (er) { } stage.classList.add('dragging'); }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (drag.axis === 'x') { try { stage.setPointerCapture(e.pointerId); } catch (er) { } stage.classList.add('dragging'); }
      }
      if (drag.axis !== 'x') return;
      if (Math.abs(dx) > 4) drag.moved = true;
      var w = stage.clientWidth || 1;
      var raw = drag.p0 - dx / (w * 0.7);
      p = raw < 0 ? raw * 0.3 : raw > N - 1 ? N - 1 + (raw - N + 1) * 0.3 : raw;
      var now = performance.now();
      drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
      swayV = (e.clientX - drag.lastX);
      drag.lastX = e.clientX; drag.lastT = now;
      touch(); dirty = true; kick();
    });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null; stage.classList.remove('dragging');
      if (d.axis === 'x' && d.moved) {
        var base = Math.round(d.p0), i = Math.round(p);
        if (Math.abs(d.v) > 0.35) i = d.v < 0 ? base + 1 : base - 1;
        go(i);
      } else if (!d.moved && d.axis !== 'y') {
        go(target >= N - 1 ? 0 : target + 1); // a tap moves the story on
      }
    }
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', function (e) { if (drag && e.pointerId === drag.id) { drag = null; stage.classList.remove('dragging'); go(Math.round(p)); } });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(target + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(target - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(N - 1); }
    });
    root.querySelectorAll('.pup-prev').forEach(function (b) { b.addEventListener('click', function () { go(target - 1); }); });
    root.querySelectorAll('.pup-next').forEach(function (b) { b.addEventListener('click', function () { go(target >= N - 1 ? 0 : target + 1); }); });
    steps.forEach(function (b) { b.addEventListener('click', function () { go(Number(b.getAttribute('data-go'))); }); });

    resize();
    if (window.ResizeObserver) new ResizeObserver(function () { resize(); render(performance.now()); }).observe(stage);
    else window.addEventListener('resize', resize);
    var nudged = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) {
          kick();
          // once, show that it moves sideways
          if (!nudged && !reduced && !interacted) { nudged = true; setTimeout(function () { if (!interacted) { target = 0.22; setTimeout(function () { if (!interacted) target = 0; }, 650); } }, 700); }
        }
      }, { threshold: 0.3 }).observe(stage);
    } else { visible = true; kick(); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { dirty = true; render(performance.now()); });
    render(performance.now());
    sync();
    return { relabel: function () { sync(); dirty = true; render(performance.now()); }, go: go, get: function () { return p; } };
  }

  return { init: init, stories: STORIES };
})();
