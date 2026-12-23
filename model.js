/* Интерфейс расчётной модели цикла: форма → расчёт (rankine.js) → числа, таблица, T–s диаграмма. */
(function () {
  'use strict';
  var R = window.Rankine;
  if (!R) return;

  var $ = function (id) { return document.getElementById(id); };
  var form = $('model-form');
  if (!form) return;

  function num(v, d) {
    if (d === undefined) d = 2;
    return Number(v).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function kelvinToC(T) { return T - 273.15; }

  function setErr(msg) {
    var box = $('model-error');
    box.hidden = !msg;
    box.textContent = msg || '';
  }

  /* ---- T–s диаграмма ---- */
  function diagram(res) {
    var W = 720, H = 430, L = 56, Rr = 16, Tp = 30, B = 42;
    var dome = { s: [], t: [] }, i, p, st;
    var left = [], right = [];
    for (i = 0; i <= 70; i++) {
      p = Math.exp(Math.log(0.001) + (Math.log(21.5) - Math.log(0.001)) * i / 70);
      st = R.sat(p);
      left.push([st.sl, kelvinToC(st.T)]);
      right.push([st.sv, kelvinToC(st.T)]);
    }
    var proc = res.states.map(function (s) { return [s.s, kelvinToC(s.T)]; });
    var all = left.concat(right, proc);
    var sMin = 0, sMax = 0, tMin = 0, tMax = 0;
    all.forEach(function (pt) {
      sMax = Math.max(sMax, pt[0]); tMax = Math.max(tMax, pt[1]);
    });
    sMax = Math.ceil((sMax + 0.3) * 2) / 2;
    tMax = Math.ceil((tMax + 40) / 50) * 50;
    var X = function (s) { return L + (s - sMin) / (sMax - sMin) * (W - L - Rr); };
    var Y = function (t) { return H - B - (t - tMin) / (tMax - tMin) * (H - B - Tp); };
    var path = function (pts) {
      return pts.map(function (pt, k) { return (k ? 'L' : 'M') + X(pt[0]).toFixed(1) + ' ' + Y(pt[1]).toFixed(1); }).join(' ');
    };

    var g = [];
    var tStep = tMax > 500 ? 100 : 50, t;
    for (t = 0; t <= tMax; t += tStep) {
      g.push('<line x1="' + L + '" y1="' + Y(t).toFixed(1) + '" x2="' + (W - Rr) + '" y2="' + Y(t).toFixed(1) + '" stroke="#e6edf5"/>');
      g.push('<text x="' + (L - 8) + '" y="' + (Y(t) + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#6b7f96">' + t + '</text>');
    }
    var s;
    for (s = 0; s <= sMax; s += 1) {
      g.push('<line x1="' + X(s).toFixed(1) + '" y1="' + Tp + '" x2="' + X(s).toFixed(1) + '" y2="' + (H - B) + '" stroke="#e6edf5"/>');
      g.push('<text x="' + X(s).toFixed(1) + '" y="' + (H - B + 18) + '" text-anchor="middle" font-size="12" fill="#6b7f96">' + s + '</text>');
    }
    g.push('<path d="' + path(left) + '" fill="none" stroke="#9db6cf" stroke-width="1.6"/>');
    g.push('<path d="' + path(right) + '" fill="none" stroke="#9db6cf" stroke-width="1.6"/>');
    g.push('<path d="' + path(proc) + '" fill="none" stroke="#c2410c" stroke-width="2.4" stroke-linejoin="round"/>');
    proc.forEach(function (pt, k) {
      g.push('<circle cx="' + X(pt[0]).toFixed(1) + '" cy="' + Y(pt[1]).toFixed(1) + '" r="4" fill="#c2410c"/>');
      if (k === 0 || k === proc.length - 1) {
        g.push('<text x="' + (X(pt[0]) + 8).toFixed(1) + '" y="' + (Y(pt[1]) - 6).toFixed(1) +
          '" font-size="12" fill="#8a3309">' + (k === 0 ? '1' : '2') + '</text>');
      }
    });
    g.push('<text x="' + (W / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="13" fill="#44596f">s, кДж/(кг·К)</text>');
    g.push('<text transform="translate(16 ' + ((H - B + Tp) / 2).toFixed(1) + ') rotate(-90)" ' +
      'text-anchor="middle" font-size="13" fill="#44596f">t, °C</text>');

    $('ts-plot').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" ' +
      'aria-label="T–s диаграмма: линия насыщения и линия процесса расширения пара в турбине">' + g.join('') + '</svg>';
  }

  /* ---- таблица точек ---- */
  function table(res) {
    var rows = res.states.map(function (st, k) {
      var flow = res.flows && res.flows[k - 1] !== undefined ? res.flows[k - 1] : null;
      return '<tr><th scope="row">' + st.label + '</th>' +
        '<td data-label="p, МПа">' + num(st.p, st.p < 0.1 ? 4 : 2) + '</td>' +
        '<td data-label="t, °C">' + num(kelvinToC(st.T), 1) + '</td>' +
        '<td data-label="h, кДж/кг">' + num(st.h, 1) + '</td>' +
        '<td data-label="s, кДж/(кг·К)">' + num(st.s, 4) + '</td>' +
        '<td data-label="степень сухости x">' + (st.x === null || st.x === undefined ? 'пар перегрет' : num(st.x, 4)) + '</td></tr>';
    }).join('');
    $('model-points').innerHTML = rows;
  }

  function extractions(res) {
    if (!res.pExt.length) { $('model-ext').innerHTML = '<p class="hint">Отборов нет: цикл без регенерации.</p>'; return; }
    var rows = res.pExt.map(function (p, j) {
      return '<tr><th scope="row">Отбор ' + (j + 1) + '</th>' +
        '<td data-label="давление, МПа">' + num(p, 3) + '</td>' +
        '<td data-label="t насыщения, °C">' + num(kelvinToC(R.sat(p).T), 1) + '</td>' +
        '<td data-label="доля отбора α">' + num(res.alpha[j], 4) + '</td>' +
        '<td data-label="h пара, кДж/кг">' + num(res.hExt[j], 1) + '</td></tr>';
    }).join('');
    $('model-ext').innerHTML = '<div class="table-card"><table class="results">' +
      '<caption class="sr-only">Отборы пара на регенерацию</caption><thead><tr>' +
      '<th scope="col">Отбор</th><th scope="col">p, МПа</th><th scope="col">t<sub>нас</sub>, °C</th>' +
      '<th scope="col">доля α</th><th scope="col">h, кДж/кг</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function show(res) {
    var ch = R.lossesChain(res.eta, res.eta);
    $('model-eta').textContent = num(res.eta * 100, 2);
    $('model-cards').innerHTML = [
      ['Проверка по теплоте 1 − q₂/q₁', num(res.etaCheck * 100, 2) + ' %'],
      ['Работа турбины', num(res.wTurb, 1) + ' кДж/кг'],
      ['Работа насосов', num(res.wPump, 1) + ' кДж/кг'],
      ['Подведённая теплота q₁', num(res.q1, 1) + ' кДж/кг'],
      ['Отданная теплота q₂', num(res.q2, 1) + ' кДж/кг'],
      ['Температура питательной воды', num(res.tFw, 1) + ' °C'],
      ['Степень сухости на выхлопе', res.xExh === null ? 'пар перегрет' : num(res.xExh, 3)],
      ['Удельный расход топлива', num(ch.bFuel, 1) + ' г у.т./(кВт·ч)']
    ].map(function (c) {
      return '<div class="mc"><span class="mc-k">' + c[0] + '</span><span class="mc-v">' + c[1] + '</span></div>';
    }).join('');
    var warn = '';
    if (res.xExh !== null && res.xExh < 0.86) {
      warn = 'Степень сухости на выхлопе ' + num(res.xExh, 3) +
        ' — ниже 0,86. На реальной турбине такая влажность размывает лопатки: нужен промперегрев или более высокая t₀.';
    }
    $('model-warn').hidden = !warn;
    $('model-warn').innerHTML = warn ? '<strong>Внимание:</strong> ' + warn : '';
    table(res);
    extractions(res);
    diagram(res);
    $('model-out').hidden = false;
  }

  function read() {
    var v = function (id) { return parseFloat($(id).value.replace(',', '.')); };
    var o = {
      p0: v('m-p0'), t0: v('m-t0'), pk: v('m-pk'), z: parseInt($('m-z').value, 10),
      etaOi: v('m-eoi'), etaPump: v('m-epump'),
      reheat: $('m-rh').checked, pRh: v('m-prh'), tRh: v('m-trh')
    };
    if (!isFinite(o.p0) || o.p0 <= 0 || o.p0 > 30) throw new Error('Давление свежего пара: от 0,1 до 30 МПа.');
    if (!isFinite(o.t0) || o.t0 < 100 || o.t0 > 700) throw new Error('Температура свежего пара: от 100 до 700 °C.');
    if (!isFinite(o.pk) || o.pk < 0.001 || o.pk > 0.5) throw new Error('Давление в конденсаторе: от 0,001 до 0,5 МПа.');
    if (!isFinite(o.etaOi) || o.etaOi <= 0 || o.etaOi > 1) throw new Error('КПД турбины: от 0 до 1.');
    if (!isFinite(o.etaPump) || o.etaPump <= 0 || o.etaPump > 1) throw new Error('КПД насосов: от 0 до 1.');
    if (o.reheat && (!isFinite(o.pRh) || o.pRh <= o.pk || o.pRh >= o.p0)) {
      throw new Error('Давление промперегрева должно быть между давлением в конденсаторе и давлением свежего пара.');
    }
    if (o.reheat && (!isFinite(o.tRh) || o.tRh < 100 || o.tRh > 700)) throw new Error('Температура промперегрева: от 100 до 700 °C.');
    return o;
  }

  function run() {
    setErr('');
    var o;
    try { o = read(); } catch (e) { setErr(e.message); return; }
    var btn = $('model-go');
    btn.disabled = true;
    btn.textContent = 'Считаю…';
    setTimeout(function () {
      try {
        var res = R.optimize(o.p0, o.t0, o.z, o.pk, o.etaOi, o.etaPump,
          o.reheat ? o.pRh : null, o.reheat ? o.tRh : null);
        show(res);
      } catch (e) {
        setErr('Не удалось посчитать: ' + e.message + '. Попробуйте другие параметры.');
      }
      btn.disabled = false;
      btn.textContent = 'Посчитать цикл';
    }, 20);
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); run(); });

  $('m-rh').addEventListener('change', function () {
    $('m-rh-fields').hidden = !this.checked;
  });

  var preset = $('model-k300');
  if (preset) {
    preset.addEventListener('click', function () {
      $('m-p0').value = '23.5'; $('m-t0').value = '540'; $('m-pk').value = '0.0035';
      $('m-z').value = '3'; $('m-eoi').value = '0.85'; $('m-epump').value = '0.85';
      $('m-rh').checked = true; $('m-rh-fields').hidden = false;
      $('m-prh').value = '3.5'; $('m-trh').value = '540';
      run();
    });
  }

  run();
})();
