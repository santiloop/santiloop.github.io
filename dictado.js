/* Entiende series dictadas ("cincuenta kilos, diez, diez, nueve") con reglas fijas, sin IA.
   Es VoiceSetParser.cs (C#) pasado a JavaScript para probarlo en el navegador. */
(function (raiz) {
  'use strict';
  var MAX_SERIES = 20, PESO_IMPLICITO = 20;
  var UNIDADES = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
    trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21,
    veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
  var DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  var CENTENAS = { cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700,
    ochocientos: 800, novecientos: 900, mil: 1000 };
  function conjunto(t) { var c = Object.create(null); t.split(' ').forEach(function (p) { c[p] = true; }); return c; }
  var KILOS = conjunto('kilos kilo kg kgs k');
  var CAMBIO = conjunto('despues luego subi baje pase subo bajo paso cambie');
  var SERIES = conjunto('series serie');
  var RELLENO = conjunto('y e de a al el la los las eh em este bueno hice hizo me salio salieron reps rep repes repeticion repeticiones veces vez ok listo dale ' +
    'primera segunda tercera cuarta ultima otra mas en total');
  function tiene(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function tramo() { return { peso: null, reps: [], series: null, por: null, esperaPeso: false }; }
  function conContenido(t) { return t.peso !== null || t.reps.length > 0 || t.por !== null || t.series !== null; }

  // Si el tramo ya tenía peso y repeticiones, un peso nuevo empieza otro tramo.
  function ponerPeso(tramos, kg) {
    var t = tramos[tramos.length - 1];
    if (t.peso !== null && t.reps.length > 0) { t = tramo(); tramos.push(t); }
    t.peso = kg; t.esperaPeso = false;
    return t;
  }

  function entender(texto) {
    var fichas = separar(texto || ''), noEntendi = [], tramos = [tramo()], huboCambio = false;
    function ver(i) { return i < fichas.length ? fichas[i] : {}; }
    for (var i = 0; i < fichas.length; i++) {
      var f = fichas[i], t = tramos[tramos.length - 1];
      if (f.numero !== undefined) {
        var sig = ver(i + 1);
        if (sig.palabra && KILOS[sig.palabra]) { ponerPeso(tramos, f.numero); i++; continue; }             // "50 kilos"
        if (t.esperaPeso) {                                                                                 // "con 40", "después 50"
          t.esperaPeso = false; ponerPeso(tramos, f.numero);
          if (ver(i + 1).palabra && KILOS[ver(i + 1).palabra]) i++;
          continue;
        }
        if (sig.palabra === 'por' && ver(i + 2).numero !== undefined) { t.por = [f.numero, ver(i + 2).numero]; i += 2; continue; }  // "60 por 8"
        if (sig.palabra && SERIES[sig.palabra]) {                                                           // "3 series de 10"
          i++; t.series = f.numero;
          if (ver(i + 1).palabra === 'de' && ver(i + 2).numero !== undefined) { t.reps.push(ver(i + 2).numero); i += 2; }
          continue;
        }
        t.reps.push(f.numero);
        continue;
      }
      var p = f.palabra;
      if (p === 'con') t.esperaPeso = true;
      else if (p === 'sin' && ver(i + 1).palabra === 'peso') { ponerPeso(tramos, 0); i++; }
      else if (p === 'peso' && ver(i + 1).palabra === 'corporal') { ponerPeso(tramos, 0); i++; }
      else if (CAMBIO[p]) {
        huboCambio = true;
        if (conContenido(t)) tramos.push(tramo());
        tramos[tramos.length - 1].esperaPeso = true;
        if (ver(i + 1).palabra === 'a') i++;
      }
      else if (!RELLENO[p] && !KILOS[p] && !SERIES[p] && p !== 'por' && p !== 'peso') noEntendi.push(f.original);
    }
    var series = [], pesoAnterior = null;
    tramos.forEach(function (t, n) {
      resolver(t, n === 0, huboCambio);
      var peso = t.peso !== null ? t.peso : pesoAnterior;
      t.reps.slice(0, MAX_SERIES - series.length).forEach(function (r) { series.push({ peso: peso, reps: r }); });
      pesoAnterior = peso;
    });
    return { series: series, noEntendi: noEntendi };
  }

  // Al terminar la frase: "A por B", "N series" y el peso sin decir "kilos".
  function resolver(t, primero, huboCambio) {
    if (t.por) {
      var a = t.por[0], b = t.por[1];
      if (t.series !== null) { if (t.peso === null) t.peso = a; t.reps.unshift(b); }
      else if (t.peso !== null || (a <= 10 && a === Math.floor(a))) { t.series = a; t.reps.unshift(b); }
      else { t.peso = a; t.reps.unshift(b); }
    }
    if (t.peso === null && t.reps.length >= 2 && t.series === null && ((huboCambio && primero) || t.reps[0] >= PESO_IMPLICITO)) t.peso = t.reps.shift();
    if (t.series !== null && t.reps.length > 0) {
      var total = Math.floor(Math.min(Math.max(t.series, 1), MAX_SERIES));
      while (t.reps.length < total) t.reps.push(t.reps[t.reps.length - 1]);
    }
  }

  function separar(texto) {
    var n = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
    // "52,5" es un número; "10,10,9" y "10, 10" son listas.
    n = n.replace(/\d+[.,]\d(?![\d.,])/g, function (m, pos) {
      return /(\w|\d[.,]\s?)$/.test(n.slice(0, pos)) ? m : m.replace(',', '.');
    });
    n = n.replace(/(\d)\s*x\s*(\d)/g, '$1 por $2').replace(/(\d)(kg|kilos?)\b/g, '$1 $2').replace(/[^\p{L}\d.\s]/gu, ' ');
    var palabras = n.split(/\s+/).map(function (w) { return w.replace(/^\.+|\.+$/g, ''); }).filter(Boolean);
    // Chrome a veces escribe "cuarto" cuando se dijo "cuatro", salvo que sea un ordinal ("el cuarto").
    palabras.forEach(function (w, i) {
      if (w !== 'cuarto') return;
      var ordinal = /^(el|la|en|al|del)$/.test(palabras[i - 1] || '') || /^(serie|series|set|vez|ejercicio)$/.test(palabras[i + 1] || '');
      if (!ordinal) palabras[i] = 'cuatro';
    });
    var fichas = [], c = { i: 0 };
    while (c.i < palabras.length) {
      var desde = c.i, numero = leerNumero(palabras, c);
      if (numero !== null) fichas.push({ numero: numero, original: palabras.slice(desde, c.i).join(' ') });
      else { fichas.push({ palabra: palabras[c.i], original: palabras[c.i] }); c.i++; }
    }
    return fichas;
  }

  function leerNumero(w, c) {
    var valor;
    if (/^(\d+(\.\d*)?|\.\d+)$/.test(w[c.i])) { valor = parseFloat(w[c.i]); c.i++; }
    else { valor = leerPalabras(w, c); if (valor === null) return null; }
    if (w[c.i] === 'y' && /^medi[oa]$/.test(w[c.i + 1] || '')) { valor += 0.5; c.i += 2; }                   // "y medio"
    else if (/^(coma|punto)$/.test(w[c.i] || '') && c.i + 1 < w.length) {                                    // "coma cinco"
      var d = /^\d$/.test(w[c.i + 1]) ? +w[c.i + 1] : tiene(UNIDADES, w[c.i + 1]) && UNIDADES[w[c.i + 1]] < 10 ? UNIDADES[w[c.i + 1]] : null;
      if (d !== null) { valor = Math.round((valor + d / 10) * 10) / 10; c.i += 2; }
    }
    return valor;
  }

  function leerPalabras(w, c) {
    var desde = c.i, total = 0;
    if (tiene(CENTENAS, w[c.i])) {
      total = CENTENAS[w[c.i]]; c.i++;
      if (total === 1000 || c.i >= w.length) return total;
    }
    if (tiene(DECENAS, w[c.i])) {
      total += DECENAS[w[c.i]]; c.i++;
      var u = w[c.i] === 'y' && tiene(UNIDADES, w[c.i + 1]) ? UNIDADES[w[c.i + 1]] : 0;                      // "treinta y cinco"
      if (u >= 1 && u <= 9) { total += u; c.i += 2; }
    } else if (tiene(UNIDADES, w[c.i])) { total += UNIDADES[w[c.i]]; c.i++; }
    return c.i > desde ? total : null;
  }

  raiz.Dictado = { entender: entender };
})(typeof window === 'undefined' ? globalThis : window);
