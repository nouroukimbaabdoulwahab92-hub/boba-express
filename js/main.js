/* Boba Express : l'atelier de composition
   La carte (section #carte du HTML) sert de source unique : l'atelier lit
   les gammes, les prix et les couleurs directement dans ses attributs data-. */

(function () {
  "use strict";

  /* ---------- Réglages modifiables ---------- */

  // Points de vente proposés pour commander (numéros sans espaces, avec l'indicatif 227).
  var BOUTIQUES = [
    { nom: "Centre Aéré", tel: "22777394165" },
    { nom: "Plateau", tel: "22799758689" },
    { nom: "Nouveau Marché", tel: "22799490999" },
    { nom: "Référence · Château Vert (Boba Plus)", tel: "22797941426" }
  ];
  var SUPPLEMENT = 500;      // prix d'un supplément en F CFA
  var CIBLE = 0.86;          // hauteur de la ligne parfaite (0 à 1)

  var PERLES = [
    { id: "tapioca", nom: "Tapioca", desc: "Les classiques, moelleuses et sucrées.", grad: "g-tapioca", puce: "#2b1810" },
    { id: "fraise", nom: "Perles fraise", desc: "Elles éclatent sous la dent.", grad: "g-fraise", puce: "#f24e66" },
    { id: "mangue", nom: "Perles mangue", desc: "Un jus de mangue à chaque bulle.", grad: "g-mangue", puce: "#ffb320" },
    { id: "passion", nom: "Perles passion", desc: "Acidulées, parfaites avec les fruits.", grad: "g-passion", puce: "#f2c418" }
  ];
  var COULIS = [
    { id: "caramel", nom: "Caramel", desc: "Doux et gourmand.", couleur: "#b5651d" },
    { id: "chocolat", nom: "Chocolat", desc: "Les belles traces sur les parois.", couleur: "#4a2614" },
    { id: "fraise", nom: "Fraise", desc: "Rouge vif et fruité.", couleur: "#d81e3c" },
    { id: "aucun", nom: "Sans coulis", desc: "Le parfum, rien que le parfum.", couleur: null }
  ];
  var GLACONS = [
    { id: "normal", nom: "Normal", desc: "Bien frais, comme on le sert.", nb: 6 },
    { id: "peu", nom: "Un peu", desc: "Frais, plus de boisson.", nb: 3 },
    { id: "sans", nom: "Sans glaçons", desc: "Pour ceux qui boivent lentement.", nb: 0 }
  ];
  var TOPPINGS = [
    { id: "chantilly", nom: "Chantilly", desc: "Un nuage sous le couvercle." },
    { id: "perles", nom: "Perles en plus", desc: "Double dose de perles." }
  ];
  var OPACITE = { lait: 0.93, smoothie: 0.96, the: 0.72, fruit: 0.8, granite: 0.88 };

  var ETAPES = [
    { id: "parfum", label: "Parfum" },
    { id: "taille", label: "Gobelet" },
    { id: "perles", label: "Perles" },
    { id: "coulis", label: "Coulis" },
    { id: "glacons", label: "Glaçons" },
    { id: "verser", label: "Verser" },
    { id: "topping", label: "Topping" },
    { id: "fermer", label: "Fermer" }
  ];

  /* ---------- Outils ---------- */

  var SVGNS = "http://www.w3.org/2000/svg";
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function d(ms) { return RM ? 1 : ms; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function prix(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " F CFA"; }
  function minuscule(s) { return /^[A-ZÀ-Ý][a-zà-ÿ]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function anim(node, frames, opts) {
    if (!node.animate) return { finished: Promise.resolve() };
    return node.animate(frames, Object.assign({ fill: "both" }, opts, { duration: d(opts.duration || 400) }));
  }

  // Géométrie du gobelet (unités du viewBox 400 x 600)
  var HAUT = 172, BAS = 540, PLEIN = 182, PENTE = 25.5 / 362;
  function murG(y) { return 104 + (y - HAUT) * PENTE; }
  function murD(y) { return 296 - (y - HAUT) * PENTE; }
  function surface(niveau) { return BAS - niveau * (BAS - PLEIN); }

  /* ---------- Lecture de la carte ---------- */

  var GAMMES = $$(".gamme[data-gamme]").map(function (art) {
    return {
      id: art.dataset.gamme,
      nom: $("h3", art).textContent.trim(),
      type: art.dataset.type,
      prix: { M: +art.dataset.m, L: +art.dataset.l },
      parfums: $$(".parfum", art).map(function (b) {
        b.style.setProperty("--c", b.dataset.couleur);
        return { nom: b.textContent.trim(), couleur: b.dataset.couleur, bouton: b };
      })
    };
  });

  /* ---------- Éléments ---------- */

  var stage = $("#stage"), panel = $("#panel"), stepper = $("#stepper"), statusEl = $("#status");
  if (!stage || !panel) return;
  var cup = $("#cup"), cupBody = $("#cup-body"), liquid = $("#liquid");
  var gPerles = $("#pearls"), gIce = $("#ice"), gCoulis = $("#coulis"), gCream = $("#cream"), gLid = $("#lid");
  var gStrawIn = $("#straw-in"), gStrawOut = $("#straw-out"), fx = $("#fx");
  var defs = $("#cup-svg defs");

  // Filet de versage (dégradé dont la couleur suit le parfum)
  defs.insertAdjacentHTML("beforeend",
    '<linearGradient id="g-stream" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="80">' +
    '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>' +
    '<linearGradient id="g-straw" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="600">' +
    '<stop offset="0" stop-color="#F07A22"/><stop offset=".27" stop-color="#F07A22"/><stop offset=".29" stop-color="#F07A22" stop-opacity=".35"/><stop offset="1" stop-color="#F07A22" stop-opacity=".3"/></linearGradient>');
  var stream = el("rect", { x: 193, y: 0, width: 14, height: 0, rx: 7, fill: "url(#g-stream)", opacity: 0 });
  cupBody.insertBefore(stream, $(".cup__gloss", cupBody));

  /* ---------- État ---------- */

  var etat, cur, vague = { phase: 0, amp: 0 };
  function etatVide() {
    return { gamme: null, parfum: null, taille: null, perles: null, coulis: null, glacons: null,
      niveau: 0, toppings: [], ferme: false, secoue: false, fini: false };
  }

  /* ---------- Dessin du gobelet ---------- */

  // Mélange de deux couleurs hexadécimales (t = 0 : a, t = 1 : b)
  function melange(a, b, t) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    var r = Math.round(((A >> 16) & 255) * (1 - t) + ((B >> 16) & 255) * t);
    var g = Math.round(((A >> 8) & 255) * (1 - t) + ((B >> 8) & 255) * t);
    var bl = Math.round((A & 255) * (1 - t) + (B & 255) * t);
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }

  // Dégradés plus réalistes : perles gélatineuses, glaçons, boisson, chantilly
  $("#g-tapioca").innerHTML = '<stop offset="0" stop-color="#9a6a4c"/><stop offset=".28" stop-color="#5a3624"/><stop offset=".62" stop-color="#26140b"/><stop offset="1" stop-color="#0c0503"/>';
  defs.insertAdjacentHTML("beforeend",
    '<linearGradient id="g-liquid" gradientUnits="userSpaceOnUse" x1="0" y1="182" x2="0" y2="540"><stop id="liq-top" offset="0"/><stop id="liq-mid" offset=".55"/><stop id="liq-bot" offset="1"/></linearGradient>' +
    '<linearGradient id="g-ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#cdeeff" stop-opacity=".55"/></linearGradient>' +
    '<radialGradient id="g-cream" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fbf3e6"/><stop offset="1" stop-color="#e6d2b5"/></radialGradient>' +
    '<radialGradient id="g-drop" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></radialGradient>');

  // Calques supplémentaires dans le gobelet
  var clipG = liquid.parentNode;
  var gBulles = el("g", { id: "bubbles" }); clipG.insertBefore(gBulles, gPerles);
  var mousse = el("path", { class: "foam", d: "" }); clipG.insertBefore(mousse, gIce);
  var ligneSurface = el("path", { d: "", fill: "none", stroke: "#fff", "stroke-opacity": 0.45, "stroke-width": 1.6 }); clipG.insertBefore(ligneSurface, gIce);
  var eclabousse = el("ellipse", { cx: 200, cy: 0, rx: 16, ry: 3.5, opacity: 0 }); clipG.insertBefore(eclabousse, gIce);
  var gCondens = el("g", { class: "condensation", "clip-path": "url(#cup-clip)" });
  cupBody.insertBefore(gCondens, $(".cup__outline", cupBody));
  var versageActif = false;

  function lignePoints(y, amp, phase, decal) {
    var pts = [];
    for (var x = 96; x <= 304; x += 8) pts.push([x, y + decal + Math.sin(x / 22 + phase) * amp]);
    return pts;
  }
  function chemin(pts) {
    return pts.map(function (p, i) { return (i ? "L" : "M") + p[0] + " " + p[1].toFixed(1); }).join(" ");
  }

  function dessinerLiquide() {
    if (etat.niveau <= 0) {
      liquid.setAttribute("d", ""); mousse.setAttribute("d", ""); ligneSurface.setAttribute("d", "");
      eclabousse.setAttribute("opacity", 0);
      return;
    }
    var y = surface(etat.niveau), haut = lignePoints(y, vague.amp, vague.phase, 0);
    liquid.setAttribute("d", chemin(haut) + " L304 548 L96 548 Z");
    ligneSurface.setAttribute("d", chemin(haut));
    // mousse légère pour les boissons lactées et les smoothies
    var type = etat.gamme ? etat.gamme.type : "lait";
    if (type === "lait" || type === "smoothie") {
      var bas = lignePoints(y, vague.amp * 0.6, vague.phase + 1.3, type === "lait" ? 8 : 5).reverse();
      mousse.setAttribute("d", chemin(haut) + " " + chemin(bas).replace("M", "L") + " Z");
    } else mousse.setAttribute("d", "");
    // éclaboussure sous le filet pendant qu'on verse
    if (versageActif) {
      eclabousse.setAttribute("cy", (y + 1).toFixed(1));
      eclabousse.setAttribute("rx", (15 + Math.sin(vague.phase * 2.3) * 4).toFixed(1));
      eclabousse.setAttribute("opacity", 0.75);
      stream.setAttribute("width", (13 + Math.sin(vague.phase * 3.1) * 1.6).toFixed(1));
      stream.setAttribute("x", (200 - stream.getAttribute("width") / 2).toFixed(1));
    } else eclabousse.setAttribute("opacity", 0);
    flotterGlacons(y);
  }

  function couleurParfum() { return etat.parfum ? etat.parfum.couleur : "#ccc"; }

  function appliquerCouleur() {
    var c = couleurParfum(), type = etat.gamme ? etat.gamme.type : "lait";
    $("#liq-top").setAttribute("stop-color", melange(c, "#ffffff", 0.16));
    $("#liq-mid").setAttribute("stop-color", c);
    $("#liq-bot").setAttribute("stop-color", melange(c, "#000000", 0.3));
    liquid.setAttribute("fill", "url(#g-liquid)");
    liquid.setAttribute("fill-opacity", OPACITE[type] || 0.9);
    mousse.setAttribute("fill", melange(c, "#ffffff", 0.55));
    mousse.setAttribute("fill-opacity", 0.85);
    eclabousse.setAttribute("fill", melange(c, "#ffffff", 0.45));
    $$("#g-stream stop").forEach(function (s) { s.setAttribute("stop-color", c); });
  }

  // Perles : chaque perle tombe et se cale entre les autres, comme un vrai tas
  function poserPerle(existantes, r) {
    var meilleur = null, xmin = murG(BAS) + r + 2, xmax = murD(BAS) - r - 2;
    for (var k = 0; k < 8; k++) {
      var x = rand(xmin, xmax), y = 190, fond = BAS - 6 - r;
      while (y < fond) {
        var ny = y + 2, touche = false;
        for (var i = 0; i < existantes.length; i++) {
          var e = existantes[i], dx = e.x - x;
          if (dx > r + e.r || dx < -(r + e.r)) continue;
          var dy = e.y - ny, m = r + e.r - 1.2;
          if (dx * dx + dy * dy < m * m) { touche = true; break; }
        }
        if (touche) break;
        y = ny;
      }
      if (!meilleur || y > meilleur.y) meilleur = { x: x, y: y, r: r };
    }
    return meilleur;
  }
  function hautDesPerles() {
    var min = BAS;
    $$("g.perle", gPerles).forEach(function (p) { min = Math.min(min, +p.dataset.y - +p.dataset.r); });
    return min + 9;
  }

  function lacherPerles(type, n, extra, anime) {
    var def = trouver(PERLES, type), tapioca = def.id === "tapioca";
    var existantes = $$("g.perle", gPerles).map(function (p) { return { x: +p.dataset.x, y: +p.dataset.y, r: +p.dataset.r }; });
    var fin = Promise.resolve();
    var ySurf = etat.niveau > 0 ? surface(etat.niveau) : null;
    for (var i = 0; i < n; i++) {
      var s = poserPerle(existantes, rand(8.2, 9.8)), r = s.r;
      existantes.push(s);
      var pos = el("g", { class: "perle" + (extra ? " perle--extra" : ""), transform: "translate(" + s.x.toFixed(1) + " " + s.y.toFixed(1) + ")" }, gPerles);
      pos.dataset.x = s.x; pos.dataset.y = s.y; pos.dataset.r = r;
      var chute = el("g", {}, pos);
      el("circle", { r: r, fill: "url(#" + def.grad + ")", "fill-opacity": tapioca ? 0.97 : 0.86 }, chute);
      if (!tapioca) el("circle", { r: r * 0.45, cx: r * 0.12, cy: r * 0.15, fill: melange(def.puce, "#000000", 0.35), opacity: 0.35 }, chute);
      el("circle", { r: r - 0.4, fill: "none", stroke: tapioca ? "#000" : "#fff", "stroke-opacity": tapioca ? 0.28 : 0.5, "stroke-width": tapioca ? 0.9 : 1.1 }, chute);
      el("ellipse", { cx: -r * 0.32, cy: -r * 0.38, rx: r * 0.34, ry: r * 0.2, fill: "#fff", opacity: tapioca ? 0.5 : 0.85, transform: "rotate(-35 " + (-r * 0.32).toFixed(1) + " " + (-r * 0.38).toFixed(1) + ")" }, chute);
      el("circle", { cx: r * 0.38, cy: r * 0.42, r: 1, fill: "#fff", opacity: tapioca ? 0.22 : 0.4 }, chute);
      if (anime) {
        var dx = rand(170, 230) - s.x, dy = rand(-40, 10) - s.y, a;
        if (ySurf !== null) {
          // dans la boisson, elles ralentissent et coulent doucement
          var dSurf = ySurf - s.y;
          a = anim(chute, [
            { transform: "translate(" + dx + "px," + dy + "px)", easing: "cubic-bezier(.5,0,.9,.5)" },
            { transform: "translate(" + (dx * 0.4).toFixed(1) + "px," + dSurf.toFixed(1) + "px)", offset: 0.25, easing: "cubic-bezier(.15,.6,.35,1)" },
            { transform: "translate(0px,0px)" }
          ], { duration: 1700, delay: d(i * 45) });
        } else {
          a = anim(chute, [
            { transform: "translate(" + dx + "px," + dy + "px)", easing: "cubic-bezier(.5,0,.9,.5)" },
            { transform: "translate(0px,0px)", offset: 0.72, easing: "ease-out" },
            { transform: "translate(0px," + (-rand(4, 9)).toFixed(1) + "px)", offset: 0.86, easing: "ease-in" },
            { transform: "translate(0px,0px)" }
          ], { duration: 760, delay: d(i * 32) });
        }
        fin = a.finished;
      }
    }
    return fin;
  }

  // Coulis : sirop épais et brillant, avec des gouttes qui glissent lentement
  function dessinerCoulis(id, anime) {
    gCoulis.innerHTML = "";
    var c = trouver(COULIS, id);
    if (!c || !c.couleur) return Promise.resolve();
    var clair = melange(c.couleur, "#ffffff", 0.45), fin = Promise.resolve();
    // anneau de sirop sous le bord, avec un bas ondulé
    var bord = "M96 170 L304 170 L304 180";
    for (var x = 304; x >= 96; x -= 13) bord += " L" + x + " " + (180 + Math.abs(Math.sin(x * 0.37)) * 9 + rand(0, 3)).toFixed(1);
    var anneau = el("path", { d: bord + " Z", fill: c.couleur, opacity: 0.93 }, gCoulis);
    el("path", { d: "M104 175 Q200 179 296 175", stroke: clair, "stroke-width": 2, fill: "none", opacity: 0.6 }, gCoulis);

    for (var i = 0; i < 8; i++) {
      var x0 = 112 + i * 25 + rand(-6, 6), y = 182, L = rand(130, 320), p = "M" + x0.toFixed(1) + " " + y;
      var xx = x0;
      while (y < 182 + L) {
        var ny = y + rand(20, 34), nx = xx + rand(-9, 9);
        p += " Q" + (xx + rand(-12, 12)).toFixed(1) + " " + ((y + ny) / 2).toFixed(1) + " " + nx.toFixed(1) + " " + ny.toFixed(1);
        xx = nx; y = ny;
      }
      var w = rand(4.5, 9), op = rand(0.78, 0.95).toFixed(2), duree = 900 + L * 2, retard = d(i * 90);
      var g = el("g", {}, gCoulis);
      var trait = el("path", { d: p, stroke: c.couleur, "stroke-width": w.toFixed(1), fill: "none", "stroke-linecap": "round", opacity: op }, g);
      var reflet = el("path", { d: p, stroke: clair, "stroke-width": (w * 0.28).toFixed(1), fill: "none", "stroke-linecap": "round", opacity: 0.55, transform: "translate(" + (-w * 0.22).toFixed(1) + " 0)" }, g);
      // renflements le long de la coulure
      var len = trait.getTotalLength ? trait.getTotalLength() : L;
      var perlesSirop = [];
      for (var k = 0; k < 2; k++) {
        if (Math.random() < 0.6 && trait.getPointAtLength) {
          var pt = trait.getPointAtLength(len * rand(0.3, 0.85));
          perlesSirop.push(el("ellipse", { cx: pt.x.toFixed(1), cy: pt.y.toFixed(1), rx: (w * 0.62).toFixed(1), ry: (w * 0.78).toFixed(1), fill: c.couleur, opacity: op }, g));
        }
      }
      var goutte = el("g", {}, g);
      el("ellipse", { cx: xx.toFixed(1), cy: (y + w * 0.45).toFixed(1), rx: (w * 0.72).toFixed(1), ry: (w * 0.9).toFixed(1), fill: c.couleur }, goutte);
      el("circle", { cx: (xx - w * 0.25).toFixed(1), cy: (y + w * 0.2).toFixed(1), r: (w * 0.2).toFixed(1), fill: "#fff", opacity: 0.55 }, goutte);

      if (anime && trait.getTotalLength) {
        [trait, reflet].forEach(function (t) { t.style.strokeDasharray = len; });
        var a = anim(trait, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: duree, delay: retard, easing: "cubic-bezier(.4,0,.6,1)" });
        anim(reflet, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: duree, delay: retard, easing: "cubic-bezier(.4,0,.6,1)" });
        perlesSirop.concat([goutte]).forEach(function (n) {
          anim(n, [{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: duree, delay: retard });
        });
        fin = a.finished;
      }
      // la goutte du bas continue de glisser doucement
      if (!RM && goutte.animate) {
        goutte.animate([{ transform: "translate(0px,0px)" }, { transform: "translate(0px," + rand(8, 18).toFixed(0) + "px)" }],
          { duration: rand(5000, 9000), delay: (anime ? duree + retard : 0), fill: "forwards", easing: "ease-in-out" });
      }
    }
    if (anime) anim(anneau, [{ opacity: 0 }, { opacity: 0.93 }], { duration: 300 });
    return fin;
  }

  // Glaçons : facettes, reflets, bulles piégées ; ils flottent et bougent doucement
  var COUCHES = [0, 0, 0, 1, 1, 2];
  function dessinerGlacons(nb, anime) {
    gIce.innerHTML = "";
    var base = hautDesPerles() - 22;
    var places = [[150, 0], [200, -3], [249, 2], [174, -31], [225, -29], [199, -58]];
    var fin = Promise.resolve();
    for (var i = 0; i < nb; i++) {
      var pl = places[i], restY = base + pl[1];
      var pos = el("g", { class: "glacon", transform: "translate(" + pl[0] + " " + restY + ")" }, gIce);
      pos.dataset.x = pl[0]; pos.dataset.rest = restY; pos.dataset.couche = COUCHES[i];
      var chute = el("g", {}, pos);
      var bob = el("g", { class: "bob" }, chute);
      bob.style.animationDuration = rand(2.6, 4.2).toFixed(1) + "s";
      bob.style.animationDelay = (-rand(0, 3)).toFixed(1) + "s";
      var rot = el("g", { transform: "rotate(" + rand(-24, 24).toFixed(0) + ")" }, bob);
      el("rect", { x: -17, y: -17, width: 34, height: 34, rx: 7, fill: "url(#g-ice)", stroke: "#fff", "stroke-opacity": 0.9, "stroke-width": 1.6 }, rot);
      el("rect", { x: -11, y: -11, width: 22, height: 22, rx: 5, fill: "none", stroke: "#fff", "stroke-opacity": 0.4, "stroke-width": 1.2 }, rot);
      el("path", { d: "M14 -11 L14 11 Q14 14 11 14 L-9 14", stroke: "#9fd3ee", "stroke-opacity": 0.6, "stroke-width": 2, fill: "none", "stroke-linecap": "round" }, rot);
      el("path", { d: "M-12 -13 L5 -14", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.9 }, rot);
      el("path", { d: "M-14 -9 L-14 2", stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.6 }, rot);
      [[-4, 4, 1.7], [5, -3, 1.1], [2, 8, 1.3]].forEach(function (b) {
        el("circle", { cx: b[0], cy: b[1], r: b[2], fill: "#fff", opacity: 0.7 }, rot);
      });
      if (anime) {
        var a = anim(chute, [
          { transform: "translate(" + rand(-20, 20) + "px," + (-restY + 10) + "px) rotate(-40deg)", easing: "cubic-bezier(.5,0,.9,.5)" },
          { transform: "translate(0px,0px) rotate(0deg)", offset: 0.75, easing: "ease-out" },
          { transform: "translate(0px,-10px) rotate(4deg)", offset: 0.88 },
          { transform: "translate(0px,0px) rotate(0deg)" }
        ], { duration: 700, delay: d(i * 120) });
        fin = a.finished;
      }
    }
    if (etat.niveau > 0) flotterGlacons(surface(etat.niveau));
    return fin;
  }
  function flotterGlacons(ySurface) {
    $$("g.glacon", gIce).forEach(function (g) {
      var y = Math.min(+g.dataset.rest, ySurface + 12 + g.dataset.couche * 24);
      g.setAttribute("transform", "translate(" + g.dataset.x + " " + y.toFixed(1) + ")");
    });
  }

  // Bulles qui remontent dans les boissons transparentes
  function viderBulles() { gBulles.innerHTML = ""; }
  function lancerBulles() {
    viderBulles();
    var type = etat.gamme ? etat.gamme.type : "lait";
    if (RM || etat.niveau <= 0 || type === "lait" || type === "smoothie" || !gBulles.animate) return;
    var ySurf = surface(etat.niveau);
    for (var i = 0; i < 12; i++) {
      var y0 = rand(ySurf + 60, 525), x = rand(murG(y0) + 10, murD(y0) - 10);
      var b = el("circle", { cx: x.toFixed(1), cy: y0.toFixed(1), r: rand(1.1, 2.6).toFixed(1), fill: "none", stroke: "#fff", "stroke-width": 0.9, opacity: 0 }, gBulles);
      b.animate([
        { transform: "translate(0px,0px)", opacity: 0 },
        { opacity: 0.7, offset: 0.12 },
        { opacity: 0.6, offset: 0.85 },
        { transform: "translate(" + rand(-6, 6).toFixed(1) + "px," + (ySurf - y0 + 5).toFixed(1) + "px)", opacity: 0 }
      ], { duration: rand(2600, 5200), delay: rand(0, 3000), iterations: Infinity, easing: "ease-in" });
    }
  }

  // Condensation : gouttelettes sur le gobelet (visibles dès qu'il y a de la boisson)
  (function () {
    for (var i = 0; i < 48; i++) {
      var y = rand(250, 530), x = rand(murG(y) + 4, murD(y) - 4), r = rand(0.9, 3.2);
      var g = el("g", { transform: "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")" }, gCondens);
      el("ellipse", { rx: r.toFixed(1), ry: (r * 1.18).toFixed(1), fill: "url(#g-drop)", opacity: 0.55 }, g);
      el("circle", { cx: (-r * 0.3).toFixed(1), cy: (-r * 0.35).toFixed(1), r: (r * 0.32).toFixed(1), fill: "#fff", opacity: 0.85 }, g);
    }
    for (var j = 0; j < 4; j++) {
      var x0 = rand(140, 260), y1 = rand(260, 400);
      el("path", { d: "M" + x0.toFixed(1) + " " + y1.toFixed(1) + " q" + rand(-1.5, 1.5).toFixed(1) + " " + rand(8, 14).toFixed(1) + " " + rand(-1, 1).toFixed(1) + " " + rand(16, 30).toFixed(1),
        stroke: "#fff", "stroke-width": 1.3, "stroke-linecap": "round", fill: "none", opacity: 0.3 }, gCondens);
      el("ellipse", { cx: x0.toFixed(1), cy: (y1 + 32).toFixed(1), rx: 2.2, ry: 2.8, fill: "url(#g-drop)", opacity: 0.7 }, gCondens);
    }
  })();

  function dessinerChantilly(on, anime) {
    gCream.innerHTML = "";
    if (!on) return;
    var boules = [[118, 170, 15], [146, 166, 18], [176, 164, 19], [206, 163, 20], [236, 165, 19], [264, 167, 17], [286, 171, 13],
      [134, 150, 16], [164, 144, 20], [198, 140, 22], [232, 144, 20], [262, 150, 16], [176, 124, 18], [214, 122, 18], [196, 106, 14]];
    boules.forEach(function (b) {
      el("ellipse", { cx: b[0] + 2, cy: b[1] + b[2] * 0.55, rx: b[2] * 0.9, ry: b[2] * 0.35, fill: "#b89b78", opacity: 0.18 }, gCream);
      el("circle", { cx: b[0], cy: b[1], r: b[2], fill: "url(#g-cream)" }, gCream);
      el("path", { d: "M" + (b[0] - b[2] * 0.6) + " " + (b[1] + b[2] * 0.1) + " q" + b[2] * 0.6 + " " + (-b[2] * 0.5) + " " + b[2] * 1.2 + " 0", stroke: "#e2cdae", "stroke-width": 1.3, fill: "none", opacity: 0.7 }, gCream);
    });
    el("path", { d: "M192 96 Q206 86 199 76", stroke: "#fffaf2", "stroke-width": 7, "stroke-linecap": "round", fill: "none" }, gCream);
    gCream.style.transformOrigin = "200px 172px";
    if (anime) anim(gCream, [{ transform: "scale(0.2)", opacity: 0 }, { transform: "scale(1.06)", opacity: 1, offset: 0.7 }, { transform: "scale(1)", opacity: 1 }], { duration: 650, easing: "ease-out" });
  }

  function dessinerCouvercle(anime) {
    gLid.innerHTML = "";
    var drop = el("g", {}, gLid);
    el("path", { d: "M108 162 Q112 92 200 88 Q288 92 292 162 Z", fill: "url(#g-lid)", "fill-opacity": etat.toppings.indexOf("chantilly") > -1 ? 0.42 : 0.8 }, drop);
    el("path", { d: "M128 150 Q132 110 184 100", stroke: "#fff", "stroke-opacity": 0.3, "stroke-width": 5, fill: "none", "stroke-linecap": "round" }, drop);
    el("rect", { x: 92, y: 158, width: 216, height: 18, rx: 7, fill: "#141414" }, drop);
    el("rect", { x: 98, y: 161, width: 120, height: 4, rx: 2, fill: "#fff", opacity: 0.18 }, drop);
    var coeur = el("g", { id: "heart" }, drop);
    el("rect", { x: 196, y: 82, width: 8, height: 10, rx: 2, fill: "#b51628" }, coeur);
    el("path", { d: "M200 86 C 186 76, 181 63, 191 59 C 196 57, 199 60, 200 63 C 201 60, 204 57, 209 59 C 219 63, 214 76, 200 86 Z", fill: "#E2263A" }, coeur);
    el("path", { d: "M190 64 Q192 61 195 62", stroke: "#fff", "stroke-width": 1.6, fill: "none", opacity: 0.6, "stroke-linecap": "round" }, coeur);
    if (anime) {
      return anim(drop, [
        { transform: "translate(0px,-300px)", easing: "cubic-bezier(.5,0,.9,.5)" },
        { transform: "translate(0px,0px)", offset: 0.7, easing: "ease-out" },
        { transform: "translate(0px,-12px)", offset: 0.84, easing: "ease-in" },
        { transform: "translate(0px,0px)" }
      ], { duration: 800 }).finished;
    }
    return Promise.resolve();
  }

  function planterPaille() {
    gStrawIn.innerHTML = ""; gStrawOut.innerHTML = "";
    var coeur = $("#heart");
    if (coeur) {
      coeur.style.transformBox = "view-box"; coeur.style.transformOrigin = "200px 80px";
      anim(coeur, [{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: "translate(60px,-120px) rotate(160deg)", opacity: 0 }], { duration: 700, easing: "cubic-bezier(.2,.8,.4,1)" });
    }
    var paille = el("g", { transform: "rotate(7 214 300)" }, gStrawOut);
    var tige = el("g", {}, paille);
    el("rect", { x: 205, y: 44, width: 17, height: 478, rx: 6, fill: "url(#g-straw)" }, tige);
    el("rect", { x: 208, y: 44, width: 4, height: 120, rx: 2, fill: "#fff", opacity: 0.35 }, tige);
    anim(tige, [{ transform: "translate(0px,-320px)" }, { transform: "translate(0px,6px)", offset: 0.8 }, { transform: "translate(0px,0px)" }], { duration: 650, delay: d(380), easing: "ease-out" });
  }

  function confettis() {
    if (RM || !fx.animate) return;
    var r = stage.getBoundingClientRect(), cx = r.width / 2, cy = r.height * 0.32;
    for (var i = 0; i < 26; i++) {
      var p = document.createElement("i");
      p.className = "fx-pearl";
      var t = PERLES[i % 4];
      p.style.background = "radial-gradient(circle at 35% 30%, #fff8, " + t.puce + " 60%)";
      if (i % 4 === 0) p.style.background = "";
      p.style.left = cx + "px"; p.style.top = cy + "px";
      var s = rand(0.6, 1.3);
      p.style.width = p.style.height = (14 * s) + "px";
      fx.appendChild(p);
      var ang = rand(-Math.PI, 0), v = rand(120, 260);
      var dx = Math.cos(ang) * v, dy = Math.sin(ang) * v;
      p.animate([
        { transform: "translate(0,0) scale(.3)", opacity: 1 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(1)", opacity: 1, offset: 0.45 },
        { transform: "translate(" + dx * 1.3 + "px," + (dy + 320) + "px) scale(1)", opacity: 0 }
      ], { duration: rand(1300, 1900), easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = (function (n) { return function () { n.remove(); }; })(p);
    }
  }

  /* ---------- Effacer à partir d'une étape ---------- */

  function effacerDepuis(i) {
    if (i <= 0) { etat.gamme = null; etat.parfum = null; }
    if (i <= 1) { etat.taille = null; cup.classList.remove("is-m"); }
    if (i <= 2) { etat.perles = null; gPerles.innerHTML = ""; }
    if (i <= 3) { etat.coulis = null; gCoulis.innerHTML = ""; }
    if (i <= 4) { etat.glacons = null; gIce.innerHTML = ""; }
    if (i <= 5) { etat.niveau = 0; vague.amp = 0; viderBulles(); dessinerLiquide(); cup.classList.remove("has-liquid"); }
    if (i <= 6) { etat.toppings = []; gCream.innerHTML = ""; $$(".perle--extra", gPerles).forEach(function (p) { p.remove(); }); }
    if (i <= 7) { etat.ferme = false; etat.secoue = false; etat.fini = false; gLid.innerHTML = ""; gStrawIn.innerHTML = ""; gStrawOut.innerHTML = ""; cup.classList.remove("is-done", "is-shaking"); }
    appliquerCouleur();
  }

  /* ---------- Recette et prix ---------- */

  function total() {
    if (!etat.gamme) return 0;
    return etat.gamme.prix[etat.taille || "M"] + etat.toppings.length * SUPPLEMENT;
  }
  function lignesRecette() {
    var l = [];
    if (etat.parfum) l.push(["Parfum", etat.parfum.nom + " (" + etat.gamme.nom + ")", etat.parfum.couleur]);
    if (etat.taille) l.push(["Gobelet", "Taille " + etat.taille, null]);
    if (etat.perles) { var p = trouver(PERLES, etat.perles); l.push(["Perles", p.nom, p.puce]); }
    if (etat.coulis) { var c = trouver(COULIS, etat.coulis); l.push(["Coulis", c.nom, c.couleur]); }
    if (etat.glacons) l.push(["Glaçons", trouver(GLACONS, etat.glacons).nom, "#dff4ff"]);
    if (etat.niveau > 0 && cur > 5) l.push(["Remplissage", remplissage(), null]);
    etat.toppings.forEach(function (t) { l.push(["Supplément", trouver(TOPPINGS, t).nom + " (+" + prix(SUPPLEMENT) + ")", "#fffaf2"]); });
    return l;
  }
  function remplissage() {
    var diff = etat.niveau - CIBLE;
    if (Math.abs(diff) <= 0.035) return "Pile sur la ligne";
    return diff < 0 ? "Un peu sous la ligne" : "Généreux";
  }
  function trouver(liste, id) { return liste.filter(function (x) { return x.id === id; })[0]; }

  function majRecette() {
    var ul = $("#recipe-list"), l = lignesRecette();
    ul.innerHTML = l.length ? l.filter(function (x) { return x[0] !== "Remplissage"; }).map(function (x) {
      return "<li>" + (x[2] ? '<i style="background:' + x[2] + '"></i>' : "") + esc(x[1].replace(/ \(\+.*\)$/, "")) + "</li>";
    }).join("") : '<li class="is-empty">Ta recette apparaîtra ici.</li>';
    $("#recipe-price").textContent = etat.gamme ? (etat.taille ? "" : "dès ") + prix(total()) : prix(0);
  }

  function dire(t) { statusEl.textContent = t; }

  /* ---------- Fil des étapes ---------- */

  function majStepper() {
    stepper.innerHTML = ETAPES.map(function (e, i) {
      var contenu = '<span class="num">' + (i < cur || etat.fini ? "✓" : i + 1) + '</span><span class="label">' + e.label + "</span>";
      if (!etat.fini && i === cur) return '<li><span class="is-current" aria-current="step">' + contenu + "</span></li>";
      if (i < cur || etat.fini) return '<li><button type="button" class="is-done" data-go="' + i + '" aria-label="Revenir à l\'étape ' + (i + 1) + " : " + e.label + '">' + contenu + "</button></li>";
      return "<li><span>" + contenu + "</span></li>";
    }).join("");
    var courant = $(".is-current", stepper);
    if (courant && stepper.scrollWidth > stepper.clientWidth) {
      stepper.scrollTo({ left: courant.parentNode.offsetLeft - 20, behavior: RM ? "auto" : "smooth" });
    }
  }
  stepper.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go]");
    if (b) allerA(+b.dataset.go, true);
  });

  function allerA(i, retour) {
    if (retour) {
      effacerDepuis(i);
      dire("On reprend à l'étape " + (i + 1) + ". Les ingrédients suivants ont été retirés.");
    }
    cur = i;
    etat.fini = false;
    stage.classList.toggle("is-pouring-step", ETAPES[i].id === "verser");
    afficherEtape();
  }

  function suivant() { allerA(cur + 1, false); }

  /* ---------- Rendu des étapes ---------- */

  function enTete(titre, aide) {
    return '<p class="panel__count">Étape ' + (cur + 1) + " sur " + ETAPES.length + '</p><h3 tabindex="-1">' + titre + "</h3>" +
      (aide ? '<p class="panel__hint">' + aide + "</p>" : "");
  }
  function actions(libelle, actif) {
    return '<div class="panel__actions"><button type="button" class="btn btn--orange" data-next ' + (actif ? "" : "disabled") + ">" + libelle + "</button>" +
      (cur > 0 ? '<button type="button" class="link-back" data-back>Étape précédente</button>' : "") + "</div>";
  }
  function carteOption(o, choisi, extra) {
    return '<button type="button" class="option" data-id="' + o.id + '" aria-pressed="' + (choisi ? "true" : "false") + '">' +
      (extra && extra.badge ? '<span class="option__badge">' + extra.badge + "</span>" : "") +
      (extra && extra.visuel ? extra.visuel : "") +
      '<span class="option__name">' + o.nom + "</span>" +
      (o.desc ? '<span class="option__desc">' + o.desc + "</span>" : "") +
      (extra && extra.prix ? '<span class="option__price">' + extra.prix + "</span>" : "") + "</button>";
  }
  function visuelRond(couleurs) {
    return '<svg class="option__visual" viewBox="0 0 44 44" aria-hidden="true">' + couleurs.map(function (c, i) {
      var pos = [[14, 28], [28, 28], [21, 16]][i];
      return '<circle cx="' + pos[0] + '" cy="' + pos[1] + '" r="8" fill="' + c + '"/><circle cx="' + (pos[0] - 2.5) + '" cy="' + (pos[1] - 2.5) + '" r="2" fill="#fff" opacity=".6"/>';
    }).join("") + "</svg>";
  }
  function visuelGobelet(taille) {
    var s = taille === "M" ? 0.8 : 1;
    return '<svg class="option__visual" viewBox="0 0 44 44" aria-hidden="true"><g transform="translate(22 42) scale(' + s + ') translate(-22 -42)">' +
      '<path d="M9 8h26l-3.5 34h-19z" fill="' + couleurParfum() + '" stroke="#1C1411" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="7" y="4" width="30" height="5" rx="2" fill="#1C1411"/></g></svg>';
  }
  function visuelCoulis(c) {
    if (!c) return '<svg class="option__visual" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="14" fill="none" stroke="#c9b8aa" stroke-width="3"/><path d="M12 32L32 12" stroke="#c9b8aa" stroke-width="3"/></svg>';
    return '<svg class="option__visual" viewBox="0 0 44 44" aria-hidden="true"><path d="M8 6h28" stroke="' + c + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M13 6v18M22 6v26M31 6v14" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/><circle cx="22" cy="35" r="4" fill="' + c + '"/></svg>';
  }
  function visuelGlacons(nb) {
    var cubes = [[8, 22], [22, 24], [15, 9]].slice(0, nb === 6 ? 3 : nb === 3 ? 2 : 0);
    if (!cubes.length) return '<svg class="option__visual" viewBox="0 0 44 44" aria-hidden="true"><rect x="12" y="12" width="20" height="20" rx="5" fill="none" stroke="#c9b8aa" stroke-width="3" stroke-dasharray="4 3"/></svg>';
    return '<svg class="option__visual" viewBox="0 0 44 44" aria-hidden="true">' + cubes.map(function (c) {
      return '<rect x="' + c[0] + '" y="' + c[1] + '" width="15" height="15" rx="4" fill="#dff4ff" stroke="#8cc7e6" stroke-width="2"/>';
    }).join("") + "</svg>";
  }

  function conseilCoulis() {
    var n = etat.parfum.nom.toLowerCase();
    if (/choco|oreo/.test(n)) return "chocolat";
    if (/caramel|café|spéculoos|banane|vanille|coco|taro/.test(n)) return "caramel";
    if (/fraise/.test(n)) return "fraise";
    return etat.gamme.type === "lait" ? "caramel" : "aucun";
  }
  function conseilPerles() {
    var n = etat.parfum.nom.toLowerCase();
    if (etat.gamme.type === "lait") return "tapioca";
    if (/fraise|grenadine|pastèque|cassis/.test(n)) return "fraise";
    if (/mangue|pêche|orange|tropical/.test(n)) return "mangue";
    return "passion";
  }

  var RENDUS = {
    parfum: function () {
      var html = enTete("Quel parfum te fait envie ?", "Touche un parfum pour le choisir. Le prix dépend de la gamme.") + '<div class="flavors">';
      GAMMES.forEach(function (g) {
        html += '<div class="flavors__group"><p class="flavors__title">' + esc(g.nom) + "<span>dès " + prix(g.prix.M) + '</span></p><div class="chips">';
        g.parfums.forEach(function (p, j) {
          var on = etat.parfum === p;
          html += '<button type="button" class="chip" data-g="' + g.id + '" data-p="' + j + '" aria-pressed="' + on + '"><i style="background:' + p.couleur + '"></i>' + esc(p.nom) + "</button>";
        });
        html += "</div></div>";
      });
      html += "</div>" + actions("Suivant : le gobelet", !!etat.parfum);
      return html;
    },
    taille: function () {
      var g = etat.gamme;
      return enTete("Quelle taille de gobelet ?", "Ton " + esc(minuscule(etat.parfum.nom)) + " existe en deux tailles.") +
        '<div class="options">' +
        carteOption({ id: "M", nom: "Taille M", desc: "Pour une pause fraîcheur." }, etat.taille === "M", { visuel: visuelGobelet("M"), prix: prix(g.prix.M) }) +
        carteOption({ id: "L", nom: "Taille L", desc: "Pour les grandes soifs." }, etat.taille === "L", { visuel: visuelGobelet("L"), prix: prix(g.prix.L) }) +
        "</div>" + actions("Suivant : les perles", !!etat.taille);
    },
    perles: function () {
      var c = conseilPerles();
      return enTete("Choisis tes perles.", "Elles tombent au fond du gobelet. C'est la base de tout bubble tea.") +
        '<div class="options">' + PERLES.map(function (p) {
          return carteOption(p, etat.perles === p.id, { visuel: visuelRond([p.puce, p.puce, p.puce]), badge: p.id === c ? "Conseillé" : "" });
        }).join("") + "</div>" + actions("Suivant : le coulis", !!etat.perles);
    },
    coulis: function () {
      var c = conseilCoulis();
      return enTete("Un coulis sur les parois ?", "Il dessine de belles traces le long du gobelet.") +
        '<div class="options">' + COULIS.map(function (o) {
          return carteOption(o, etat.coulis === o.id, { visuel: visuelCoulis(o.couleur), badge: o.id === c ? "Conseillé" : "" });
        }).join("") + "</div>" + actions("Suivant : les glaçons", !!etat.coulis);
    },
    glacons: function () {
      return enTete("Combien de glaçons ?", "Il fait chaud à Niamey. On te conseille la dose normale.") +
        '<div class="options">' + GLACONS.map(function (o) {
          return carteOption(o, etat.glacons === o.id, { visuel: visuelGlacons(o.nb), badge: o.id === "normal" ? "Conseillé" : "" });
        }).join("") + "</div>" + actions("Suivant : verser", !!etat.glacons);
    },
    verser: function () {
      return enTete("À toi de verser.", "Garde le bouton appuyé pour verser la base " + esc(minuscule(etat.parfum.nom)) + ". Relâche quand tu arrives sur la ligne pointillée.") +
        '<div class="pour"><button type="button" class="pour__btn" id="pour-btn"><span class="pour__fill"></span><span>Maintenir pour verser</span></button>' +
        '<div class="pour__meter" aria-hidden="true"><i></i><b style="left:' + CIBLE * 100 + '%"></b></div>' +
        '<p class="pour__feedback" id="pour-feedback" aria-live="polite">' + messageVersage() + "</p></div>" +
        actions("Suivant : le topping", etat.niveau >= 0.6);
    },
    topping: function () {
      return enTete("Un petit plus ?", "Tu peux en prendre un, les deux, ou aucun. " + prix(SUPPLEMENT) + " chacun.") +
        '<div class="options">' + TOPPINGS.map(function (o) {
          var vis = o.id === "chantilly"
            ? '<svg class="option__visual" viewBox="0 0 44 44" aria-hidden="true"><circle cx="14" cy="28" r="9" fill="#fffaf2" stroke="#d9c4a8" stroke-width="2"/><circle cx="30" cy="28" r="9" fill="#fffaf2" stroke="#d9c4a8" stroke-width="2"/><circle cx="22" cy="17" r="10" fill="#fffaf2" stroke="#d9c4a8" stroke-width="2"/></svg>'
            : visuelRond(["#2b1810", "#2b1810", "#2b1810"]);
          return carteOption(o, etat.toppings.indexOf(o.id) > -1, { visuel: vis, prix: "+ " + prix(SUPPLEMENT) });
        }).join("") + "</div>" +
        actions(etat.toppings.length ? "Suivant : fermer" : "Sans supplément, on ferme", true);
    },
    fermer: function () {
      var html = enTete(etat.ferme ? "Maintenant, secoue-le !" : "On ferme le gobelet.",
        etat.ferme ? "Un bon boba se secoue pour bien mélanger le parfum et les perles." : "Le couvercle se pose, avec son petit cœur rouge.");
      html += '<div class="panel__actions">';
      if (!etat.ferme) html += '<button type="button" class="btn btn--orange" data-close>Poser le couvercle</button>';
      else html += '<button type="button" class="btn btn--orange" data-shake>Secouer mon boba</button>';
      html += '<button type="button" class="link-back" data-back>Étape précédente</button></div>';
      return html;
    }
  };

  function afficherEtape() {
    majStepper();
    majRecette();
    var e = ETAPES[cur];
    panel.innerHTML = '<div class="panel__step">' + RENDUS[e.id]() + "</div>";
    brancher(e.id);
    var h = $("h3", panel);
    if (h && aDejaInteragi) h.focus({ preventScroll: true });
    if (aDejaInteragi) recadrer();
  }

  // Garde le panneau visible sous le gobelet après un changement d'étape
  var aDejaInteragi = false;
  function recadrer() {
    var empile = window.matchMedia("(max-width: 980px)").matches;
    var limite = empile ? stage.getBoundingClientRect().bottom : 84;
    var top = panel.getBoundingClientRect().top;
    if (top < limite - 4 || top > window.innerHeight - 120) {
      window.scrollBy({ top: top - limite - 12, behavior: RM ? "auto" : "smooth" });
    }
  }

  function selectionUnique(onChoix) {
    $$(".option", panel).forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".option", panel).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        onChoix(b.dataset.id);
        majRecette();
        var n = $("[data-next]", panel);
        if (n) n.disabled = false;
      });
    });
  }

  function brancher(id) {
    var next = $("[data-next]", panel), back = $("[data-back]", panel);
    if (next) next.addEventListener("click", function () { aDejaInteragi = true; suivant(); });
    if (back) back.addEventListener("click", function () { aDejaInteragi = true; allerA(cur - 1, true); });

    if (id === "parfum") {
      $$(".chip", panel).forEach(function (b) {
        b.addEventListener("click", function () {
          $$(".chip", panel).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          var g = GAMMES.filter(function (x) { return x.id === b.dataset.g; })[0];
          choisirParfum(g, g.parfums[+b.dataset.p]);
          next.disabled = false;
        });
      });
    }
    if (id === "taille") {
      selectionUnique(function (t) {
        etat.taille = t;
        cup.classList.toggle("is-m", t === "M");
        dire(t === "M" ? "Gobelet M posé sur le comptoir." : "Gobelet L posé sur le comptoir. Grande soif !");
      });
    }
    if (id === "perles") {
      selectionUnique(function (p) {
        etat.perles = p;
        gPerles.innerHTML = "";
        dire("Les " + trouver(PERLES, p).nom.toLowerCase().replace("tapioca", "perles de tapioca") + " tombent au fond du gobelet.");
        lacherPerles(p, 30, false, true);
      });
    }
    if (id === "coulis") {
      selectionUnique(function (c) {
        etat.coulis = c;
        dire(c === "aucun" ? "Pas de coulis : le parfum restera bien net." : "Le coulis " + trouver(COULIS, c).nom.toLowerCase() + " coule le long des parois.");
        dessinerCoulis(c, true);
      });
    }
    if (id === "glacons") {
      selectionUnique(function (g) {
        etat.glacons = g;
        var o = trouver(GLACONS, g);
        dire(o.nb ? o.nb + " glaçons tombent sur les perles." : "Sans glaçons, c'est noté.");
        dessinerGlacons(o.nb, true);
      });
    }
    if (id === "verser") brancherVersage();
    if (id === "topping") {
      $$(".option", panel).forEach(function (b) {
        b.addEventListener("click", function () {
          var t = b.dataset.id, i = etat.toppings.indexOf(t), on = i === -1;
          if (on) etat.toppings.push(t); else etat.toppings.splice(i, 1);
          b.setAttribute("aria-pressed", String(on));
          if (t === "chantilly") { dessinerChantilly(on, true); dire(on ? "Un nuage de chantilly se pose sur le dessus." : "Chantilly retirée."); }
          if (t === "perles") {
            if (on) { lacherPerles(etat.perles, 20, true, true); dire("Une deuxième poignée de perles plonge dans ton boba."); }
            else { $$(".perle--extra", gPerles).forEach(function (p) { p.remove(); }); dire("Perles en plus retirées."); }
          }
          majRecette();
          next.textContent = etat.toppings.length ? "Suivant : fermer" : "Sans supplément, on ferme";
        });
      });
    }
    if (id === "fermer") {
      var close = $("[data-close]", panel), shake = $("[data-shake]", panel);
      if (close) close.addEventListener("click", function () {
        close.disabled = true;
        dire("Le couvercle se pose. Clac !");
        dessinerCouvercle(true).then(function () { etat.ferme = true; afficherEtape(); });
      });
      if (shake) shake.addEventListener("click", function () {
        shake.disabled = true;
        dire("Ça secoue, ça mélange...");
        cup.classList.remove("is-shaking"); void cup.getBoundingClientRect(); cup.classList.add("is-shaking");
        setTimeout(function () { cup.classList.remove("is-shaking"); etat.secoue = true; finale(); }, d(950));
      });
    }
  }

  function choisirParfum(g, p) {
    etat.gamme = g; etat.parfum = p;
    appliquerCouleur();
    majRecette();
    dire(p.nom + " : excellent choix. Gamme " + g.nom + ", dès " + prix(g.prix.M) + ".");
  }

  /* ---------- Versage ---------- */

  function messageVersage() {
    var n = etat.niveau, diff = n - CIBLE;
    if (n <= 0) return "Le gobelet attend sa boisson.";
    if (n >= 0.995) return "Plein à ras bord. Généreux !";
    if (n < 0.6) return "Encore un peu, continue de verser.";
    if (Math.abs(diff) <= 0.035) return "Pile sur la ligne. Du travail de pro !";
    if (diff < 0) return "Presque. Tu peux encore verser un peu.";
    return "Au-dessus de la ligne : généreux, on ne dira rien.";
  }

  function brancherVersage() {
    var btn = $("#pour-btn"), fill = $(".pour__fill", btn), meter = $(".pour__meter i", panel);
    var fb = $("#pour-feedback"), next = $("[data-next]", panel);
    var actif = false, dernier = 0, raf = 0, calme = 0;

    function maj() {
      fill.style.transform = "scaleX(" + etat.niveau + ")";
      meter.style.transform = "scaleX(" + etat.niveau + ")";
      dessinerLiquide();
      var y = surface(etat.niveau);
      stream.setAttribute("height", Math.max(0, y));
    }
    function boucle(t) {
      var dt = Math.min(0.05, (t - dernier) / 1000); dernier = t;
      vague.phase += dt * 9;
      if (actif) {
        etat.niveau = Math.min(1, etat.niveau + dt * 0.3);
        vague.amp = Math.min(4, vague.amp + dt * 12);
        if (etat.niveau >= 1) arreter();
      } else {
        calme += dt;
        vague.amp = Math.max(1, vague.amp - dt * 4);
      }
      maj();
      if (actif || calme < 1) raf = requestAnimationFrame(boucle);
      else { vague.amp = 1; maj(); }
    }
    function demarrer() {
      if (actif || etat.niveau >= 1) return;
      actif = true; calme = 0; versageActif = true;
      viderBulles();
      btn.classList.add("is-active");
      cup.classList.add("has-liquid");
      stream.setAttribute("opacity", 1);
      $("span:last-child", btn).textContent = "Ça coule...";
      cancelAnimationFrame(raf);
      dernier = performance.now();
      raf = requestAnimationFrame(boucle);
    }
    function arreter() {
      if (!actif) return;
      actif = false; versageActif = false;
      lancerBulles();
      btn.classList.remove("is-active");
      stream.setAttribute("opacity", 0);
      $("span:last-child", btn).textContent = etat.niveau >= 1 ? "C'est plein" : "Maintenir pour verser";
      fb.textContent = messageVersage();
      dire(messageVersage());
      next.disabled = etat.niveau < 0.6;
      majRecette();
    }

    btn.addEventListener("pointerdown", function (e) { e.preventDefault(); aDejaInteragi = true; if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId); demarrer(); });
    btn.addEventListener("pointerup", arreter);
    btn.addEventListener("pointercancel", arreter);
    btn.addEventListener("lostpointercapture", arreter);
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    btn.addEventListener("keydown", function (e) {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); demarrer(); }
    });
    btn.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); arreter(); } });
    btn.addEventListener("blur", arreter);
    maj();
  }

  /* ---------- Produit fini ---------- */

  function finale() {
    etat.fini = true;
    cup.classList.add("is-done");
    planterPaille();
    confettis();
    dire("Ton boba est prêt. Bonne dégustation !");
    majStepper();
    majRecette();

    var lignes = lignesRecette().map(function (l) {
      return "<li><span>" + l[0] + "</span><span>" + esc(l[1]) + "</span></li>";
    }).join("");
    var options = BOUTIQUES.map(function (b, i) { return '<option value="' + i + '">' + esc(b.nom) + "</option>"; }).join("");

    panel.innerHTML = '<div class="panel__step">' +
      '<p class="panel__count">C\'est prêt</p>' +
      '<h3 class="final__title" tabindex="-1">Ton boba ' + esc(minuscule(etat.parfum.nom)) + " est prêt !</h3>" +
      '<p class="panel__hint">Voici ta recette. Montre-la au comptoir ou envoie-la à ta boutique.</p>' +
      '<ul class="final__list">' + lignes + "</ul>" +
      '<p class="final__total"><span>Total</span><strong>' + prix(total()) + "</strong></p>" +
      '<div class="order"><label for="boutique">Commander dans quelle boutique ?</label>' +
      '<select id="boutique">' + options + "</select>" +
      '<div class="order__actions"><a class="btn btn--orange" id="wa" target="_blank" rel="noopener">Commander sur WhatsApp</a>' +
      '<a class="btn btn--line" id="tel">Appeler la boutique</a></div>' +
      '<p class="order__note">Ton message est déjà écrit : il ne reste qu\'à l\'envoyer.</p></div>' +
      '<div class="panel__actions"><button type="button" class="btn btn--dark" data-restart>Composer un autre boba</button></div>' +
      "</div>";

    var sel = $("#boutique", panel);
    function majLiens() {
      var b = BOUTIQUES[+sel.value];
      $("#wa", panel).href = "https://wa.me/" + b.tel + "?text=" + encodeURIComponent(messageCommande(b));
      $("#tel", panel).href = "tel:+" + b.tel;
    }
    sel.addEventListener("change", majLiens);
    majLiens();
    $("[data-restart]", panel).addEventListener("click", function () {
      effacerDepuis(0);
      dire("Gobelet propre. Choisis ton prochain parfum.");
      allerA(0, false);
    });
    $("h3", panel).focus({ preventScroll: true });
    recadrer();
  }

  function messageCommande(b) {
    var p = [etat.parfum.nom + " (" + etat.gamme.nom + ")", "taille " + etat.taille, trouver(PERLES, etat.perles).nom.toLowerCase()];
    if (etat.coulis !== "aucun") p.push("coulis " + trouver(COULIS, etat.coulis).nom.toLowerCase());
    p.push("glaçons : " + trouver(GLACONS, etat.glacons).nom.toLowerCase());
    etat.toppings.forEach(function (t) { p.push(trouver(TOPPINGS, t).nom.toLowerCase()); });
    return "Bonjour Boba Express " + b.nom + " ! Je voudrais commander ce boba composé sur votre site : " +
      p.join(", ") + ". Total : " + prix(total()).replace(/ | /g, " ") + ". Merci !";
  }

  /* ---------- Depuis la carte ---------- */

  GAMMES.forEach(function (g) {
    g.parfums.forEach(function (p) {
      p.bouton.setAttribute("aria-label", "Composer un boba " + p.nom + ", " + g.nom);
      p.bouton.addEventListener("click", function () {
        aDejaInteragi = false;   // pas de recadrage : on fait défiler jusqu'à l'atelier juste après
        effacerDepuis(0);
        choisirParfum(g, p);
        allerA(1, false);
        aDejaInteragi = true;
        var cible = $(".atelier__grid").getBoundingClientRect().top + window.scrollY - 150;
        window.scrollTo({ top: cible, behavior: RM ? "auto" : "smooth" });
      });
    });
  });

  /* ---------- Menu mobile ---------- */

  var burger = $(".burger"), nav = $("#nav");
  if (burger) {
    burger.addEventListener("click", function () {
      var ouvert = burger.getAttribute("aria-expanded") === "true";
      burger.setAttribute("aria-expanded", String(!ouvert));
      burger.setAttribute("aria-label", ouvert ? "Ouvrir le menu" : "Fermer le menu");
      nav.classList.toggle("is-open", !ouvert);
    });
    $$("a", nav).forEach(function (a) {
      a.addEventListener("click", function () {
        burger.setAttribute("aria-expanded", "false");
        burger.setAttribute("aria-label", "Ouvrir le menu");
        nav.classList.remove("is-open");
      });
    });
  }

  /* ---------- Démarrage ---------- */

  etat = etatVide();
  cur = 0;
  appliquerCouleur();
  dessinerLiquide();
  afficherEtape();
})();
