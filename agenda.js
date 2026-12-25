/* La regla que decide qué horarios ofrecer.
   Es la misma de CalculadoraHorarios.cs (C#), pasada a JavaScript para poder probarla en el navegador.
   Trabaja con minutos desde las 0:00, y además de la lista de horarios devuelve por qué se descartó cada uno. */
(function (raiz) {
  'use strict';

  // Hay choque si los turnos se pisan o si entre uno y otro queda menos que el traslado.
  function seCruzan(inicio, fin, ocupado, traslado) {
    return inicio < ocupado.fin + traslado && ocupado.inicio < fin + traslado;
  }

  /* datos: { franjas:[{desde,hasta}], ocupados:[{inicio,fin}], duracion, traslado, intervalo, minimoInicio }
     devuelve: [{ inicio, fin, franja, motivo }]   motivo: null | 'cierre' | 'anticipacion' | 'traslado' | 'ocupado' */
  function calcular(datos) {
    if (datos.intervalo <= 0) throw new Error('El intervalo entre horarios tiene que ser mayor a cero.');
    var salida = [];
    if (datos.duracion <= 0) return salida;
    datos.franjas.filter(function (f) { return f.hasta > f.desde; }).forEach(function (franja) {
      // Regla 2: un horario cada cierto intervalo desde el inicio de la franja.
      for (var inicio = franja.desde; inicio < franja.hasta; inicio += datos.intervalo) {
        var fin = inicio + datos.duracion, motivo = null, choque = null;
        // Regla 3: el turno termina dentro de la franja.
        if (fin > franja.hasta) motivo = 'cierre';
        // Regla 5: anticipación mínima.
        else if (inicio < datos.minimoInicio) motivo = 'anticipacion';
        else {
          // Regla 4: entre dos turnos seguidos queda al menos el tiempo de traslado.
          choque = datos.ocupados.filter(function (o) { return seCruzan(inicio, fin, o, datos.traslado); })[0] || null;
          if (choque) motivo = seCruzan(inicio, fin, choque, 0) ? 'ocupado' : 'traslado';
        }
        salida.push({ inicio: inicio, fin: fin, franja: franja, motivo: motivo, choque: choque });
      }
    });
    return salida.sort(function (a, b) { return a.inicio - b.inicio; });
  }

  function libres(datos) {
    return calcular(datos).filter(function (h) { return !h.motivo; }).map(function (h) { return h.inicio; });
  }

  raiz.Agenda = { calcular: calcular, libres: libres };
})(typeof window === 'undefined' ? globalThis : window);
