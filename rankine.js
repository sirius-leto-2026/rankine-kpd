/* Свойства воды и пара по IAPWS-IF97 (области 1, 2, линия насыщения 4)
   и расчёт цикла Ренкина с регенерацией и промперегревом.
   Порт расчётной части проекта с Python на JavaScript: тот же алгоритм,
   те же формулы, чтобы расчёт работал прямо в браузере.
   Единицы: p — МПа, T — К, h — кДж/кг, s — кДж/(кг·К), v — м³/кг. */
(function (global) {
  'use strict';

  var R = 0.461526;

  /* ---- область 1: вода ---- */
  var I1 = [0,0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,3,3,3,4,4,4,5,8,8,21,23,29,30,31,32];
  var J1 = [-2,-1,0,1,2,3,4,5,-9,-7,-1,0,1,3,-3,0,1,3,17,-4,0,6,-5,-2,10,-8,-11,-6,-29,-31,-38,-39,-40,-41];
  var N1 = [0.14632971213167,-0.84548187169114,-3.756360367204,3.3855169168385,
    -0.95791963387872,0.15772038513228,-0.016616417199501,8.1214629983568e-04,
    2.8319080123804e-04,-6.0706301565874e-04,-0.018990068218419,-0.032529748770505,
    -0.021841717175414,-5.283835796993e-05,-4.7184321073267e-04,-3.0001780793026e-04,
    4.7661393906987e-05,-4.4141845330846e-06,-7.2694996297594e-16,-3.1679644845054e-05,
    -2.8270797985312e-06,-8.5205128120103e-10,-2.2425281908e-06,-6.5171222895601e-07,
    -1.4341729937924e-13,-4.0516996860117e-07,-1.2734301741641e-09,-1.7424871230634e-10,
    -6.8762131295531e-19,1.4478307828521e-20,2.6335781662795e-23,-1.1947622640071e-23,
    1.8228094581404e-24,-9.3537087292458e-26];

  function r1(p, T) {
    var pi = p / 16.53, tau = 1386.0 / T, a = 7.1 - pi, b = tau - 1.222;
    var g = 0, gp = 0, gt = 0, i;
    for (i = 0; i < N1.length; i++) {
      g += N1[i] * Math.pow(a, I1[i]) * Math.pow(b, J1[i]);
      gp += -N1[i] * I1[i] * Math.pow(a, I1[i] - 1) * Math.pow(b, J1[i]);
      gt += N1[i] * J1[i] * Math.pow(a, I1[i]) * Math.pow(b, J1[i] - 1);
    }
    return { h: R * T * tau * gt, s: R * (tau * gt - g), v: R * T / (p * 1000) * pi * gp };
  }

  /* ---- область 2: перегретый пар ---- */
  var J0 = [0,1,-5,-4,-3,-2,-1,2,3];
  var N0 = [-9.6927686500217,10.086655968018,-0.005608791128302,0.071452738081455,
    -0.40710498223928,1.4240819171444,-4.383951131945,-0.28408632460772,0.021268463753307];
  var IR = [1,1,1,1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,5,6,6,6,7,7,7,8,8,9,10,10,10,16,16,18,20,20,20,21,22,23,24,24,24];
  var JR = [0,1,2,3,6,1,2,4,7,36,0,1,3,6,35,1,2,3,7,3,16,35,0,11,25,8,36,13,4,10,14,29,50,57,20,35,48,21,53,39,26,40,58];
  var NR = [-1.7731742473213e-03,-0.017834862292358,-0.045996013696365,-0.057581259083432,
    -0.05032527872793,-3.3032641670203e-05,-1.8948987516315e-04,-3.9392777243355e-03,
    -0.043797295650573,-2.6674547914087e-05,2.0481737692309e-08,4.3870667284435e-07,
    -3.227767723857e-05,-1.5033924542148e-03,-0.040668253562649,-7.8847309559367e-10,
    1.2790717852285e-08,4.8225372718507e-07,2.2922076337661e-06,-1.6714766451061e-11,
    -2.1171472321355e-03,-23.895741934104,-5.905956432427e-17,-1.2621808899101e-06,
    -0.038946842435739,1.1256211360459e-11,-8.2311340897998,1.9809712802088e-08,
    1.0406965210174e-19,-1.0234747095929e-13,-1.0018179379511e-09,-8.0882908646985e-11,
    0.10693031879409,-0.33662250574171,8.9185845355421e-25,3.0629316876232e-13,
    -4.2002467698208e-06,-5.9056029685639e-26,3.7826947613457e-06,-1.2768608934681e-15,
    7.3087610595061e-29,5.5414715350778e-17,-9.436970724121e-07];

  function r2(p, T) {
    var pi = p, tau = 540.0 / T, i;
    var g0 = Math.log(pi), g0t = 0;
    for (i = 0; i < N0.length; i++) {
      g0 += N0[i] * Math.pow(tau, J0[i]);
      g0t += N0[i] * J0[i] * Math.pow(tau, J0[i] - 1);
    }
    var gr = 0, grp = 0, grt = 0, b = tau - 0.5;
    for (i = 0; i < NR.length; i++) {
      gr += NR[i] * Math.pow(pi, IR[i]) * Math.pow(b, JR[i]);
      grp += NR[i] * IR[i] * Math.pow(pi, IR[i] - 1) * Math.pow(b, JR[i]);
      grt += NR[i] * Math.pow(pi, IR[i]) * JR[i] * Math.pow(b, JR[i] - 1);
    }
    return {
      h: R * T * tau * (g0t + grt),
      s: R * (tau * (g0t + grt) - (g0 + gr)),
      v: R * T / (p * 1000) * pi * (1 / pi + grp)
    };
  }

  /* ---- линия насыщения и граница 2–3 ---- */
  var N4 = [0.11670521452767e4,-0.72421316703206e6,-0.17073846940092e2,0.12020824702470e5,
    -0.32325550322333e7,0.14915108613530e2,-0.48232657361591e4,0.40511340542057e6,
    -0.23855557567849,0.65017534844798e3];

  function psat(T) {
    var n = N4, th = T + n[8] / (T - n[9]);
    var A = th * th + n[0] * th + n[1];
    var B = n[2] * th * th + n[3] * th + n[4];
    var C = n[5] * th * th + n[6] * th + n[7];
    return Math.pow(2 * C / (-B + Math.sqrt(B * B - 4 * A * C)), 4);
  }

  function tsat(p) {
    var n = N4, be = Math.pow(p, 0.25);
    var E = be * be + n[2] * be + n[5];
    var F = n[0] * be * be + n[3] * be + n[6];
    var G = n[1] * be * be + n[4] * be + n[7];
    var D = 2 * G / (-F - Math.sqrt(F * F - 4 * E * G));
    return (n[9] + D - Math.sqrt((n[9] + D) * (n[9] + D) - 4 * (n[8] + n[9] * D))) / 2;
  }

  function tB23(p) {
    return 0.57254459862746e3 + Math.sqrt((p - 0.13918839778870e2) / 0.10192970039326e-2);
  }

  /* Поиск корня делением отрезка пополам — замена brentq. */
  function bisect(f, lo, hi, tol) {
    var flo = f(lo), fhi = f(hi), mid, fm, i;
    if (flo === 0) return lo;
    if (fhi === 0) return hi;
    if (flo * fhi > 0) throw new Error('корень не отделён');
    for (i = 0; i < 200; i++) {
      mid = 0.5 * (lo + hi);
      fm = f(mid);
      if (fm === 0 || (hi - lo) < (tol || 1e-10)) return mid;
      if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
    }
    return 0.5 * (lo + hi);
  }

  function sat(p) {
    var T = tsat(p), l = r1(p, T), v = r2(p, T);
    return { T: T, hl: l.h, hv: v.h, sl: l.s, sv: v.s, vl: l.v };
  }

  /* h, s по давлению и температуре: вода или перегретый пар */
  function pt(p, T) {
    if ((p < 22.064 && T > tsat(p)) || (p >= 22.064 && T >= tB23(p))) {
      var g = r2(p, T); return { h: g.h, s: g.s };
    }
    if (T > 623.15) throw new Error('область 3 (около критической точки) не реализована');
    var w = r1(p, T); return { h: w.h, s: w.s };
  }

  /* состояние после изоэнтропного процесса до давления p */
  function ps(p, s) {
    var st = sat(p), x, lo, T;
    if (s <= st.sv) {
      x = (s - st.sl) / (st.sv - st.sl);
      return { h: st.hl + x * (st.hv - st.hl), T: st.T, x: x };
    }
    lo = p <= 16.529 ? st.T : tB23(p);
    T = bisect(function (t) { return r2(p, t).s - s; }, lo, 1073.15, 1e-9);
    return { h: r2(p, T).h, T: T, x: null };
  }

  /* состояние по давлению и энтальпии */
  function ph(p, h) {
    var st = sat(p), x, lo, T;
    if (h <= st.hv) {
      x = (h - st.hl) / (st.hv - st.hl);
      return { s: st.sl + x * (st.sv - st.sl), T: st.T, x: x };
    }
    lo = p <= 16.529 ? st.T : tB23(p);
    T = bisect(function (t) { return r2(p, t).h - h; }, lo, 1073.15, 1e-9);
    return { s: r2(p, T).s, T: T, x: null };
  }

  /* вода после изоэнтропного сжатия в насосе */
  function waterPs(p, s) {
    var T = bisect(function (t) { return r1(p, t).s - s; }, 273.15, 623.15, 1e-10);
    return { h: r1(p, T).h, T: T };
  }

  /* ---- цикл ---- */
  var PK = 0.004, ETA_MECH = 0.99, ETA_GEN = 0.985, ETA_BOILER = 0.92, ETA_PIPE = 0.98;
  var B_FUEL_K = 122.8;   /* г у.т./(кВт·ч) при КПД = 1 */

  function cycle(p0, t0, pExt, pk, etaOi, etaPump, pRh, tRh) {
    pk = pk === undefined ? PK : pk;
    etaOi = etaOi === undefined ? 1.0 : etaOi;
    etaPump = etaPump === undefined ? 1.0 : etaPump;
    pExt = (pExt || []).slice().sort(function (a, b) { return b - a; });
    var z = pExt.length, i, j, k;
    for (i = 0; i < z; i++) {
      if (pExt[i] >= p0 || pExt[i] <= pk) throw new Error('давления отборов должны лежать между pк и p0');
    }
    var reheat = pRh !== undefined && pRh !== null;
    if (reheat && !(pk < pRh && pRh < p0)) throw new Error('давление промперегрева должно лежать между pк и p0');

    var T0 = t0 + 273.15;
    var st1 = pt(p0, T0);
    var states = [{ p: p0, h: st1.h, s: st1.s, T: T0, x: null, label: '1 — свежий пар' }];

    /* узлы линии расширения: отборы, промперегрев, конденсатор */
    var nodes = [];
    for (j = 0; j < z; j++) nodes.push({ p: pExt[j], kind: 0, j: j });
    if (reheat) nodes.push({ p: pRh, kind: 1, j: null });
    nodes.sort(function (a, b) { return (b.p - a.p) || (a.kind - b.kind); });
    nodes.push({ p: pk, kind: 2, j: null });

    var steps = [], hExt = new Array(z).fill(0);
    var h = st1.h, s = st1.s, rh = null;
    for (i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      var hs = ps(nd.p, s).h;
      var hNew = h - etaOi * (h - hs);
      var stNew = ph(nd.p, hNew);
      steps.push(h - hNew);
      h = hNew; s = stNew.s;
      if (nd.kind === 0) {
        hExt[nd.j] = h;
        states.push({ p: nd.p, h: h, s: s, T: stNew.T, x: stNew.x, label: 'отбор ' + (nd.j + 1) });
      } else if (nd.kind === 1) {
        var above = 0;
        for (k = 0; k < z; k++) if (pExt[k] >= pRh) above++;
        states.push({ p: nd.p, h: h, s: s, T: stNew.T, x: stNew.x, label: 'выход ЦВД' });
        var hot = pt(pRh, tRh + 273.15);
        rh = { above: above, hCold: h, hHot: hot.h };
        h = hot.h; s = hot.s;
        states.push({ p: nd.p, h: h, s: s, T: tRh + 273.15, x: null, label: 'после промперегрева' });
      } else {
        states.push({ p: nd.p, h: h, s: s, T: stNew.T, x: stNew.x, label: '2 — выхлоп турбины' });
      }
    }
    var xExh = states[states.length - 1].x;

    /* водяной тракт снизу вверх: конденсатор → насос → ПНД … → насос → котёл */
    var pressUp = [pk].concat(pExt.slice().reverse(), [p0]);
    var satPts = [], pumpOut = [], water = [];
    for (k = 0; k < pressUp.length - 1; k++) satPts.push(sat(pressUp[k]));
    for (k = 0; k < satPts.length; k++) {
      var iso = waterPs(pressUp[k + 1], satPts[k].sl);
      var hOut = satPts[k].hl + (iso.h - satPts[k].hl) / etaPump;
      pumpOut.push(hOut);
      water.push({ p: pressUp[k], h: satPts[k].hl, T: satPts[k].T,
        label: k === 0 ? '3 — конденсат' : 'выход подогревателя ' + (z - k + 1) });
      water.push({ p: pressUp[k + 1], h: hOut, T: null, label: 'после насоса ' + (k + 1) });
    }
    var hl = [];
    for (k = 1; k < satPts.length; k++) hl.push(satPts[k].hl);
    hl.reverse();                                   /* h' подогревателей сверху вниз */
    var hWin = [];
    for (j = 0; j < z; j++) hWin.push(pumpOut[z - 1 - j]);

    /* доли отборов из тепловых балансов смешивающих подогревателей */
    var alpha = [], rem = 1.0;
    for (j = 0; j < z; j++) {
      var a = rem * (hl[j] - hWin[j]) / (hExt[j] - hWin[j]);
      alpha.push(a);
      rem -= a;
    }

    /* работа турбины по отсекам: расход = 1 − сумма отборов выше */
    var flows = [], flow = 1.0, wT = 0;
    for (i = 0; i < nodes.length; i++) {
      flows.push(flow);
      wT += flow * steps[i];
      if (nodes[i].kind === 0) flow -= alpha[nodes[i].j];
    }
    var flowEnd = flow;
    var wP = 0;
    for (k = 0; k <= z; k++) {
      var sumAbove = 0;
      for (j = 0; j < z - k; j++) sumAbove += alpha[j];
      wP += (1.0 - sumAbove) * (pumpOut[k] - satPts[k].hl);
    }

    var hFw = pumpOut[pumpOut.length - 1];
    var q1 = st1.h - hFw;
    if (rh) {
      var sa = 0;
      for (j = 0; j < rh.above; j++) sa += alpha[j];
      q1 += (1.0 - sa) * (rh.hHot - rh.hCold);
    }
    var q2 = flowEnd * (states[states.length - 1].h - satPts[0].hl);
    var TFw = z ? sat(pExt[0]).T : satPts[0].T;

    return {
      p0: p0, t0: t0, pk: pk, pExt: pExt,
      eta: (wT - wP) / q1,          /* КПД по работе */
      etaCheck: 1.0 - q2 / q1,      /* тот же КПД по теплоте — независимая проверка */
      wTurb: wT, wPump: wP, q1: q1, q2: q2,
      alpha: alpha, tFw: TFw - 273.15, hFw: hFw, xExh: xExh, hExt: hExt,
      states: states, water: water, pRh: reheat ? pRh : null, tRh: reheat ? tRh : null,
      flows: flows
    };
  }

  /* давления отборов при равном подогреве воды в каждом подогревателе */
  function equalSplit(p0, z, pk, pMax) {
    pk = pk === undefined ? PK : pk;
    var tLo = tsat(pk), tHi = tsat(Math.min(p0, 16.0)), temps = [], j;
    if (pMax) {
      tHi = Math.min(tHi, tsat(pMax));
      for (j = 0; j < z; j++) temps.push(tLo + (tHi - tLo) * (j + 1) / z);
    } else {
      for (j = 0; j < z; j++) temps.push(tLo + (tHi - tLo) * (j + 1) / (z + 1));
    }
    return temps.map(psat).sort(function (a, b) { return b - a; });
  }

  /* подбор давлений отборов на максимум КПД (Нелдер — Мид по ln p) */
  function optimize(p0, t0, z, pk, etaOi, etaPump, pRh, tRh, pMax) {
    pk = pk === undefined ? PK : pk;
    if (!z) return cycle(p0, t0, [], pk, etaOi, etaPump, pRh, tRh);
    var hiP = pMax || Math.min(0.6 * p0, 15.0);
    var lo = Math.log(pk * 1.2), hi = Math.log(hiP);

    function f(y) {
      var i, seen = {};
      for (i = 0; i < y.length; i++) {
        if (y[i] <= lo || y[i] > hi + 1e-12) return 1.0;
        var key = y[i].toFixed(6);
        if (seen[key]) return 1.0;
        seen[key] = 1;
        if (pRh && Math.abs(Math.exp(y[i]) - pRh) < 1e-6) return 1.0;
      }
      try {
        return -cycle(p0, t0, y.map(Math.exp), pk, etaOi, etaPump, pRh, tRh).eta;
      } catch (e) { return 1.0; }
    }

    var y0 = equalSplit(p0, z, pk, pMax).map(Math.log);
    y0 = y0.map(function (v, i) { return Math.min(v, hi - 1e-3 * (i + 1)); });
    var best = nelderMead(f, y0, 400 * z + 400);
    return cycle(p0, t0, best.map(Math.exp), pk, etaOi, etaPump, pRh, tRh);
  }

  /* компактный Нелдер — Мид */
  function nelderMead(f, x0, maxIter) {
    var n = x0.length, i, j;
    var simplex = [x0.slice()];
    for (i = 0; i < n; i++) {
      var p = x0.slice();
      p[i] = p[i] !== 0 ? p[i] * 1.05 : 0.00025;
      simplex.push(p);
    }
    var fv = simplex.map(f);
    function order() {
      var idx = simplex.map(function (_, k) { return k; });
      idx.sort(function (a, b) { return fv[a] - fv[b]; });
      simplex = idx.map(function (k) { return simplex[k]; });
      fv = idx.map(function (k) { return fv[k]; });
    }
    order();
    for (var it = 0; it < maxIter; it++) {
      var spread = 0;
      for (i = 1; i <= n; i++) for (j = 0; j < n; j++) {
        spread = Math.max(spread, Math.abs(simplex[i][j] - simplex[0][j]));
      }
      if (spread < 1e-4 && Math.abs(fv[n] - fv[0]) < 1e-9) break;
      var centroid = new Array(n).fill(0);
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) centroid[j] += simplex[i][j] / n;
      var xr = centroid.map(function (c, k) { return c + (c - simplex[n][k]); });
      var fr = f(xr);
      if (fr < fv[0]) {
        var xe = centroid.map(function (c, k) { return c + 2 * (c - simplex[n][k]); });
        var fe = f(xe);
        if (fe < fr) { simplex[n] = xe; fv[n] = fe; } else { simplex[n] = xr; fv[n] = fr; }
      } else if (fr < fv[n - 1]) {
        simplex[n] = xr; fv[n] = fr;
      } else {
        var xc = centroid.map(function (c, k) { return c + 0.5 * (simplex[n][k] - c); });
        var fc = f(xc);
        if (fc < fv[n]) { simplex[n] = xc; fv[n] = fc; }
        else {
          for (i = 1; i <= n; i++) {
            simplex[i] = simplex[i].map(function (v, k) { return simplex[0][k] + 0.5 * (v - simplex[0][k]); });
            fv[i] = f(simplex[i]);
          }
        }
      }
      order();
    }
    return simplex[0];
  }

  /* цепочка КПД от термического к станции и удельный расход топлива */
  function lossesChain(etaT, etaI, etaMech, etaGen, etaBoiler, etaPipe) {
    etaMech = etaMech === undefined ? ETA_MECH : etaMech;
    etaGen = etaGen === undefined ? ETA_GEN : etaGen;
    etaBoiler = etaBoiler === undefined ? ETA_BOILER : etaBoiler;
    etaPipe = etaPipe === undefined ? ETA_PIPE : etaPipe;
    var etaE = etaI * etaMech * etaGen;
    var etaSt = etaE * etaBoiler * etaPipe;
    return { etaT: etaT, etaI: etaI, etaE: etaE, etaSt: etaSt, bFuel: B_FUEL_K / etaSt };
  }

  var api = {
    R: R, psat: psat, tsat: tsat, tB23: tB23, sat: sat, pt: pt, ps: ps, ph: ph,
    water: r1, steam: r2, waterPs: waterPs,
    cycle: cycle, equalSplit: equalSplit, optimize: optimize, lossesChain: lossesChain,
    PK: PK
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.Rankine = api;
})(typeof window !== 'undefined' ? window : this);
