// CARTHAGO : seance Custom construite (12.12.2026).
// 1. ALL (defaut) : toute la librairie des parties choisies (Shoulders = tous ses exercices).
// 2. FULL : 6 exercices par partie, 3 series, preparation avant travail. LIGHT : 4 / 2. RECOVERY : 6 / 1, elastiques + mobilite, ni charge ni sauts.
// 3. La seance est la meme en rouvrant l'app le meme jour ; "Other session" en tire une autre.
// 4. Plusieurs parties : total <= 60 min (5 parties en FULL => 3 exercices par partie).
// 5. Rotation : un exercice fait hier (customDone) ne revient pas en premier ; Mark Complete enregistre customDone.
// 6. Zone blessee : les exercices qui chargent la zone marquee ne sont pas choisis.
const fs = require("fs"), path = require("path"), vm = require("vm");
const { JSDOM, VirtualConsole } = require("jsdom");
const { readApp, wait } = require("./_harness");
const fails = []; const chk = (c, m) => { if (!c) fails.push(m); };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "app", "program.js"), "utf8") + ";this.L=customLib;this.gz=getZones;this.rec=isRecoveryExercise;this.band=isBandedExercise;this.phase=customPhase;", ctx);
const L = ctx.L; const NOW = new Date(2026, 11, 14, 9, 0, 0);
async function run(local, steps) {
  const errors = []; const vc = new VirtualConsole(); vc.on("jsdomError", e => errors.push(e.message));
  const dom = new JSDOM(readApp(), { url: "http://localhost/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      const R = w.Date, off = NOW.getTime() - R.now();
      class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
      w.Date = D;
      const ls = Object.assign({ tier: 5, cpMode: "v2", queueMode: true, workoutHistory: {}, view: "workout", cyclePos: { 4: 0, 5: 0, 6: 0, q: 14 } }, local);
      Object.keys(ls).forEach(k => w.localStorage.setItem("carthago_" + k, JSON.stringify(ls[k])));
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }); w.scrollTo = () => {};
    } });
  await wait(1300);
  const d = dom.window.document; const btn = t => [...d.querySelectorAll("button")].find(b => b.textContent.trim() === t);
  const click = async t => { const b = typeof t === "string" ? btn(t) : t; if (!b) { fails.push("bouton absent : " + t); return; } b.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); await wait(250); };
  await click("Custom");
  const reg = { forearms: "SUPPORT", grip: "SUPPORT", neck: "SUPPORT", calves: "LOWER BODY", ankles: "LOWER BODY", stretch: "RECOVERY", mobility: "RECOVERY", arms: "UPPER BODY", shoulders: "UPPER BODY", chest: "UPPER BODY", back: "UPPER BODY", hips: "LOWER BODY", knees: "LOWER BODY", core: "SUPPORT" };
  for (const p of (local.pickParts || [])) {
    const part = () => [...d.querySelectorAll("button")].find(b => b.textContent.replace(/[^A-Za-z]/g, "") === L[p].label.replace(/[^A-Za-z]/g, "") + "ex");
    if (!part()) await click([...d.querySelectorAll("button")].filter(b => b.textContent.includes(reg[p])).pop());
    await click(part());
  }
  const o = { d, click, btn, errors, text: () => d.getElementById("root").textContent, ls: k => JSON.parse(dom.window.localStorage.getItem("carthago_" + k) || "null"),
    shown: p => L[p].exercises.filter(e => [...d.querySelectorAll("span")].some(sp => sp.textContent === e.name)).map(e => e.name),
    order: p => [...d.querySelectorAll("span")].map(sp => sp.textContent).filter(t => L[p].exercises.some(e => e.name === t)) };
  await steps(o); const errs = errors.slice(); dom.window.close(); return errs;
}
const loaded = (p, n) => !ctx.rec(L[p].exercises.find(e => e.name === n)); // "travail" (charge, tractions, sauts) par opposition a recuperation
(async () => {
  let full1, full2, other, light, rec, all, errs;
  errs = await run({ pickParts: ["shoulders"] }, async o => {
    all = o.shown("shoulders");
    await o.click("FULL"); full1 = o.order("shoulders"); chk(/FULL: 6 exercises per body part, 3 sets/.test(o.text()), "2: texte FULL absent");
    await o.click("LIGHT"); light = o.order("shoulders");
    await o.click("RECOVERY"); rec = o.order("shoulders");
    await o.click("FULL"); await o.click("↻ Other session"); other = o.order("shoulders");
    await o.click("ALL"); chk(o.shown("shoulders").length === L.shoulders.exercises.length, "1: ALL apres retour ne montre pas tout");
  });
  chk(!errs.length, "erreurs : " + errs.join(" | "));
  chk(all.length === L.shoulders.exercises.length, "1: ALL = " + all.length + "/" + L.shoulders.exercises.length);
  chk(full1.length === 6, "2: FULL = " + full1.length + " exercices"); chk(light.length === 4, "2: LIGHT = " + light.length); chk(rec.length === 6, "2: RECOVERY = " + rec.length); chk(rec.filter(n => ctx.band(L.shoulders.exercises.find(e => e.name === n))).length >= 4, "2: RECOVERY Shoulders, moins de 4 elastiques : " + rec.join(", "));
  const fl = full1.map(n => ctx.phase(L.shoulders.exercises.find(e => e.name === n), "shoulders", "full")); chk(fl.every((v, k) => !k || fl[k - 1] <= v) && fl[0] <= 1 && fl.filter(v => v >= 2 && v <= 4).length === 4, "2: FULL ordre des phases = " + fl.join());
  chk(!rec.some(n => loaded("shoulders", n)), "2: RECOVERY contient de la charge");
  chk(other.length === 6 && other.join() !== full1.join(), "3: Other session identique");
  // 3. meme seance en rouvrant (customGen persiste, condition full)
  await run({ pickParts: ["shoulders"], customGen: true, condition: "full" }, async o => { full2 = o.order("shoulders"); });
  chk(full2.join() === full1.join(), "3: seance differente en rouvrant : " + full2.join(" / "));
  // 4. cinq parties en FULL
  await run({ pickParts: ["shoulders", "hips", "knees", "back", "core"], customGen: true, condition: "full" }, async o => {
    ["shoulders", "hips", "knees", "back", "core"].forEach(p => chk(o.order(p).length >= 3 && o.order(p).length <= 4, "4: " + p + " = " + o.order(p).length));
    const m = o.text().match(/~(\d+) min/); chk(m && +m[1] <= 60, "4: temps " + (m && m[0]));
  });
  // 5. rotation + enregistrement
  let after, saved;
  await run({ pickParts: ["shoulders"], customGen: true, condition: "full", workoutHistory: { "2026-12-13": { completed: true, day: "CUSTOM", customDone: full1.slice() } } }, async o => {
    after = o.order("shoulders"); if (!after.length) { console.log("DEBUG", o.errors, o.text().slice(0, 900)); return; }
    const row = [...o.d.querySelectorAll("span")].find(sp => sp.textContent === after[0]); const cb = row.parentElement.querySelector("button"); await o.click(cb);
    const mc = [...o.d.querySelectorAll("button")].find(x => /MARK SESSION COMPLETE/i.test(x.textContent)); await o.click(mc);
    saved = (o.ls("workoutHistory") || {})["2026-12-14"];
  });
  const fresh = L.shoulders.exercises.map(e => e.name).filter(n => loaded("shoulders", n) && !full1.includes(n));
  chk(after.length === 6 && !after.filter(n => !loaded("shoulders", n)).some(n => full1.includes(n)), "5: preparation d'hier reprise");
  chk(fresh.every(n => after.includes(n)), "5: exercices charges pas faits hier absents : " + fresh.filter(n => !after.includes(n)).join(", "));
  chk(saved && saved.customDone && saved.customDone.join() === after[0], "5: customDone = " + JSON.stringify(saved && saved.customDone));
  // 6. blessure epaule sur Chest
  await run({ pickParts: ["chest"], customGen: true, condition: "light", injuries: { shoulder: true } }, async o => {
    await o.click("LIGHT");
    const got = o.order("chest"); const bad = got.filter(n => ctx.gz(n).includes("shoulder")); const safeN = L.chest.exercises.filter(e => !ctx.gz(e.name).includes("shoulder")).length;
    chk(got.length >= 2, "6: chest = " + got.length); if (safeN >= 2) chk(!bad.length, "6: exercices qui chargent l'epaule choisis : " + bad.join(", "));
  });
  // 7. RECOVERY : Arms (que du charge) emprunte de la mobilite a Shoulders / Stretch, plus aucune charge ; Calves emprunte a Ankles
  const allNames = Object.keys(L).flatMap(p => L[p].exercises.map(e => ({ n: e.name, load: /Weight/.test(e.track || "") })));
  const shownAll = o => allNames.filter((e, i) => allNames.findIndex(x => x.n === e.n) === i && [...o.d.querySelectorAll("span")].some(sp => sp.textContent === e.n));
  await run({ pickParts: ["arms"], customGen: true, condition: "recovery" }, async o => {
    await o.click("RECOVERY");
    const got = shownAll(o); chk(got.length === 6, "7: Arms recovery = " + got.length + " exercices"); chk(!got.some(e => e.load), "7: Arms recovery garde de la charge : " + got.filter(e => e.load).map(e => e.n).join(", "));
    chk(/mobility from Shoulders/.test(o.text()), "7: mention d'emprunt absente"); chk(!o.errors.length, "7: erreurs " + o.errors.join(" | "));
  });
  await run({ pickParts: ["shoulders", "arms"], customGen: true, condition: "recovery" }, async o => {
    await o.click("RECOVERY");
    const names = [...o.d.querySelectorAll("span")].map(sp => sp.textContent).filter(t => allNames.some(e => e.n === t)); chk(names.length === 12 && new Set(names).size === 12, "7: Shoulders + Arms recovery, doublon ou manque : " + names.length + "/" + new Set(names).size);
  });
  // 8. RECOVERY Knees : les elastiques / TKE attendus, aucun saut (demande de Bayram du 12.12.2026)
  await run({ pickParts: ["knees"] }, async o => {
    await o.click("RECOVERY"); const got = o.order("knees");
    ["Banded Terminal Knee Extension", "Banded Hamstring Curls", "Poliquin Step Down with TKE", "Step Up with TKE"].forEach(n => chk(got.includes(n), "8: Knees recovery sans " + n));
    chk(got.length === 6 && !got.some(n => /Jump|Skater|SQUAT$|Sled|Nordic/.test(n)), "8: Knees recovery = " + got.join(", "));
  });
  // 9. Partie Mobility dans la librairie : ALL = toute la liste (seances Mobility A + B, sans charge), RECOVERY = 6
  await run({ pickParts: ["mobility"] }, async o => {
    chk(L.mobility && L.mobility.exercises.length >= 25 && !L.mobility.exercises.some(e => /Weight/.test(e.track || "")), "9: librairie Mobility = " + (L.mobility && L.mobility.exercises.length));
    chk(o.shown("mobility").length === L.mobility.exercises.length, "9: ALL Mobility = " + o.shown("mobility").length);
    await o.click("RECOVERY"); chk(o.order("mobility").length === 6, "9: RECOVERY Mobility = " + o.order("mobility").length); chk(!o.errors.length, "9: erreurs " + o.errors.join(" | "));
  });
  // 10. Plusieurs parties qui partagent des exercices : aucun doublon, dans aucun mode
  const dupes = o => { const all = [...new Set(Object.keys(L).flatMap(q => L[q].exercises.map(e => e.name)))]; const got = [...o.d.querySelectorAll("span")].map(sp => sp.textContent).filter(t => all.includes(t)); return got.filter((n, i) => got.indexOf(n) !== i); };
  for (const combo of [["shoulders", "hips", "mobility"], ["ankles", "calves", "knees"], ["shoulders", "chest", "back", "mobility"]]) {
    await run({ pickParts: combo }, async o => {
      for (const m of ["ALL", "FULL", "LIGHT", "RECOVERY"]) { await o.click(m); const d2 = dupes(o); chk(!d2.length, "10: doublons " + combo.join("+") + " en " + m + " : " + [...new Set(d2)].join(", ")); }
      chk(!o.errors.length, "10: erreurs " + o.errors.join(" | "));
    });
  }
  // 11. Ordre logique sur plusieurs parties : phases dans l'ordre (mobilite, elastiques, puissance, force, accessoires, etirements),
  //     chaque exercice garde l'etiquette de sa partie, et ALL reste range par partie du corps.
  await run({ pickParts: ["arms", "hips", "chest", "core"] }, async o => {
    const find = n => { for (const p of ["arms", "hips", "chest", "core"]) { const e = L[p].exercises.find(x => x.name === n); if (e) return [e, p]; } return null; };
    const all = [...new Set(Object.keys(L).flatMap(q => L[q].exercises.map(e => e.name)))];
    for (const m of ["FULL", "LIGHT", "RECOVERY"]) {
      await o.click(m); const seq = [...o.d.querySelectorAll("span")].map(sp => sp.textContent).filter(t => all.includes(t));
      const ph = seq.map(n => { const f = find(n); return f ? ctx.phase(f[0], f[1], m.toLowerCase()) : null; }).filter(v => v !== null);
      chk(ph.length >= 8 && ph.every((v, k) => !k || ph[k - 1] <= v), "11: " + m + " phases pas dans l'ordre : " + ph.join());
      chk(/1 \u00B7 (MOBILITY|ACTIVATION)/.test(o.text()), "11: " + m + " sans en-tete de phase");
    }
    await o.click("FULL"); const t2 = o.text(); chk(t2.indexOf("TRAP BAR DEADLIFT") > 0 && t2.indexOf("TRAP BAR DEADLIFT") < t2.indexOf("BENCH PRESS"), "11: FULL, deadlift pas avant bench");
    chk(/STRENGTH/.test(t2) && /ACCESSORY/.test(t2) && t2.indexOf("STRENGTH") < t2.indexOf("ACCESSORY"), "11: STRENGTH / ACCESSORY");
    await o.click("ALL"); chk(!/1 \u00B7 MOBILITY/.test(o.text()) && /ARMS/.test(o.text()), "11: ALL n'est plus range par partie"); chk(!o.errors.length, "11: erreurs " + o.errors.join(" | "));
  });
  // 12. Core dans une seance construite : la planche vient apres tout le reste du travail (seuls les etirements la suivent)
  await run({ pickParts: ["core", "arms", "chest"] }, async o => {
    const all = [...new Set(Object.keys(L).flatMap(q => L[q].exercises.map(e => e.name)))];
    for (const m of ["FULL", "LIGHT"]) { await o.click(m); const seq = [...o.d.querySelectorAll("span")].map(sp => sp.textContent).filter(t => all.includes(t));
      const pi = seq.findIndex(n => /^plank\b/i.test(n)); chk(pi >= 0, "12: " + m + " sans planche");
      const after = seq.slice(pi + 1).filter(n => !/^plank\b/i.test(n)); chk(after.every(n => /stretch|release|distraction/i.test(n)), "12: " + m + " exercices apres la planche : " + after.join(", ")); }
    await o.click("ALL"); const cs = o.order("core"); chk(/^plank/i.test(cs[cs.length - 1]), "12: ALL, core ne finit pas par une planche : " + cs.slice(-2).join(", "));
  });
  if (fails.length) { console.log("ECHEC customtest :\n  " + fails.join("\n  ")); process.exit(1); }
  console.log("OK customtest : ALL montre tout, FULL 6x3 / LIGHT 4x2 / RECOVERY 6x1 elastiques + mobilite, seance stable dans la journee, Other session, <= 60 min, rotation, blessures");
})();
