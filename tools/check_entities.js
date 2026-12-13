// Checks the entity database and the results sections:  node tools/check_entities.js   (needs jsdom: npm i jsdom)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'); let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const ctx = { localStorage: { getItem() { return null; }, setItem() {} }, console }; vm.createContext(ctx);
['data.js', 'ideology_matrix.js', 'scoring.js', 'entities.js', 'world_data.js', 'books.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8').replace(/^const /gm, 'var '), ctx, { filename: f }));
const E = ctx.HV_ENTITIES, V = ctx.HV_ENTITY_VALUES;
const known = new Set(); Object.values(ctx.resultsMapping).forEach(c => Object.keys(c).forEach(v => known.add(v)));
ok(E.length === 649, 'entity count ' + E.length);
ok(V.length === known.size && V.every(v => known.has(v)), 'value list matches data.js');
const ids = new Set(); E.forEach(e => { ok(!ids.has(e.i), 'duplicate id ' + e.i); ids.add(e.i);
    ok(e.s.length === V.length && e.s.every(x => Number.isInteger(x) && x >= -100 && x <= 100), 'scores of ' + e.i);
    ok(e.s.some(x => x !== 0), 'no stance at all for ' + e.i);
    if (e.m) ok(fs.existsSync(path.join(root, e.m)), 'picture missing ' + e.m);
    if (e.t === 'nation' && e.e === 'Contemporary' && e.iso && !ctx.HV_WORLD.paths[e.iso]) console.log('  note: no outline on the map for ' + e.iso + ' (listed in the ranking only)'); });
const byT = {}; E.forEach(e => byT[e.t] = (byT[e.t] || 0) + 1); console.log('types', JSON.stringify(byT));
// every entity must be a distinct profile
const sig = new Map(); E.forEach(e => { const k = e.s.join(','); if (sig.has(k)) console.log('  identical profile:', e.n, '=', sig.get(k)); sig.set(k, e.n); });
// matching: someone who backs a figure's strongest values must find that figure near the top
const M = Object.keys(ctx.resultsMapping);
function answersFor(e) { const a = {}; e.s.map((s, i) => [V[i], s]).filter(x => Math.abs(x[1]) >= 50).forEach(([v, s]) => { const cat = M.find(c => v in ctx.resultsMapping[c]); (a[cat] = a[cat] || []).push({ value: v, agree: s / 100 }); }); return a; }
const { JSDOM } = require('jsdom');
const html = fs.readFileSync(path.join(root, 'results.html'), 'utf8');
const dom = new JSDOM('<body></body>', { runScripts: 'outside-only' }); const w = dom.window;
['entities.js', 'world_data.js', 'books.js'].forEach(f => w.eval(fs.readFileSync(path.join(root, f), 'utf8').replace(/^const /gm, 'var ')));
w.HV = { nameOf: (c, v) => ctx.HV.nameOf(c, v) };
w.eval(fs.readFileSync(path.join(root, 'entity_match.js'), 'utf8').replace(/^const /gm, 'var '));
let hit = 0, n = 0;
['viktor-orban', 'karl-marx', 'ayn-rand', 'mahatma-gandhi', 'adolf-hitler', 'emma-goldman'].forEach(id => {
    const e = E.find(x => x.i === id); if (!e) return; n++;
    const r = w.HVEntities.rank(answersFor(e)); const pos = r.findIndex(x => x.it.i === id);
    console.log(`  ${e.n}: own profile ranks #${pos + 1} (${r[0].it.n} ${r[0].s.toFixed(0)}%), furthest ${r[r.length - 1].it.n}`); if (pos < 3) hit++;
});
ok(hit === n, 'a figure is not among the top 3 for its own strong values');
const ans = answersFor(E.find(e => e.i === 'viktor-orban'));
w.document.body.innerHTML = ['figures', 'parties', 'nations', 'bodies', 'map', 'reading'].map(k => `<div id="ent-${k}"></div>`).join('');
w.HVEntities.renderAll({ figures: 'ent-figures', parties: 'ent-parties', nations: 'ent-nations', bodies: 'ent-bodies', map: 'ent-map', reading: 'ent-reading' }, ans);
const d = w.document, t = id => d.getElementById(id).textContent;
['Figures closest to you', 'Parties closest to you', 'Nations closest to you', 'Houses and bodies', 'Compatibility map', 'Further reading'].forEach((h, i) => ok(t(['ent-figures', 'ent-parties', 'ent-nations', 'ent-bodies', 'ent-map', 'ent-reading'][i]).includes(h), 'heading ' + h));
ok(/Why it fits/.test(t('ent-figures')) && /Where you differ/.test(t('ent-figures')) && /Furthest from you/.test(t('ent-figures')) && /Also close, by dimension/.test(t('ent-figures')), 'figure panel parts');
ok(d.querySelectorAll('#ent-parties .ent-chip').length >= 5, 'party tabs + furthest chips');
d.querySelectorAll('#ent-parties button.ent-chip')[1].click(); ok(/Historical/.test(t('ent-parties')), 'historical tab renders');
d.querySelectorAll('#ent-bodies button.ent-chip')[1].click(); ok(d.querySelector('#ent-bodies .ent-top b'), 'bodies tab renders');
ok(d.querySelectorAll('#ent-map path.has').length > 40, 'map has shaded countries');
ok(d.querySelectorAll('#ent-reading a').length === 3, 'three reading picks');
console.log('  figure panel:', t('ent-figures').replace(/\s+/g, ' ').slice(0, 330));
w.HVEntities.renderAll({ figures: 'ent-figures', parties: 'ent-parties', nations: 'ent-nations', bodies: 'ent-bodies', map: 'ent-map', reading: 'ent-reading' }, {});
ok(d.getElementById('ent-figures').style.display === 'none', 'hidden without answers');
// page wiring
['results.html', 'shared.html'].forEach(f => { const h = fs.readFileSync(path.join(root, f), 'utf8'); ok(/entity_match\.js/.test(h) && /HVEntities\.renderAll/.test(h) && /id="ent-reading"/.test(h), f + ' wired'); });
console.log(bad ? bad + ' problem(s)' : 'all entity checks passed'); process.exit(bad ? 1 : 0);
