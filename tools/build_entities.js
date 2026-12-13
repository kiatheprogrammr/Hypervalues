// Builds entities.js, world_data.js, books.js and media/ from a HyperAxes checkout:
//   node tools/build_entities.js ../Hyperaxes
// Every figure, party, nation, house and body of the HyperAxes database gets a score from -1 to +1 on every HyperValues
// value. HyperAxes describes them on 16 axes, so the scores are estimated from the 103 ideologies that exist in both
// projects: a ridge regression (16 axes -> 195 values) blended with a nearest-neighbour average, and the entity's own
// base ideology when it has one. The same procedure is validated by leave-one-out on those 103 ideologies.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const ha = path.resolve(process.argv[2] || path.join(root, '..', 'Hyperaxes'));
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const mtxT = fs.readFileSync(path.join(root, 'ideology_matrix.js'), 'utf8');
const MX = JSON.parse(mtxT.slice(mtxT.indexOf('{'), mtxT.lastIndexOf('}') + 1));
const V = MX.values, NV = V.length;
const ides = J(path.join(ha, 'data/ideologies.json')), ents = J(path.join(ha, 'data/entities.json'));
const norm = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
const toks = s => new Set((s.toLowerCase().match(/[a-z]+/g) || []).filter(w => !['the', 'of', 'and'].includes(w)));
const jac = (a, b) => { const A = toks(a), B = toks(b); let i = 0; A.forEach(x => B.has(x) && i++); return i / Math.max(1, A.size + B.size - i); };
const hvNames = Object.keys(MX.ideologies), hvByNorm = {}; hvNames.forEach(n => hvByNorm[norm(n)] = n);

// 1. ideologies that exist in both projects
const pairs = [];
ides.forEach(i => {
    let n = hvByNorm[norm(i.name)];
    if (!n) { const b = hvNames.map(h => [h, jac(h, i.name)]).sort((a, c) => c[1] - a[1])[0]; if (b[1] >= 0.66) n = b[0]; }
    if (n) pairs.push({ id: i.id, x: i.vector.map(v => (v - 50) / 50), y: MX.ideologies[n].s });
});
const pairById = Object.fromEntries(pairs.map(p => [p.id, p]));

// 2. ridge regression 16 axes (+ intercept) -> NV values
function ridge(train, lambda) {
    const k = 17, A = Array.from({ length: k }, () => new Array(k).fill(0)), B = Array.from({ length: k }, () => new Array(NV).fill(0));
    train.forEach(p => { const x = [1, ...p.x]; for (let a = 0; a < k; a++) { for (let b = 0; b < k; b++) A[a][b] += x[a] * x[b]; for (let v = 0; v < NV; v++) B[a][v] += x[a] * p.y[v]; } });
    for (let a = 1; a < k; a++) A[a][a] += lambda;
    for (let c = 0; c < k; c++) {            // Gauss-Jordan
        let m = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
        [A[c], A[m]] = [A[m], A[c]]; [B[c], B[m]] = [B[m], B[c]];
        const d = A[c][c]; for (let j = 0; j < k; j++) A[c][j] /= d; for (let j = 0; j < NV; j++) B[c][j] /= d;
        for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c]; if (!f) continue; for (let j = 0; j < k; j++) A[r][j] -= f * A[c][j]; for (let j = 0; j < NV; j++) B[r][j] -= f * B[c][j]; }
    }
    return B;
}
const rms = (a, b) => Math.sqrt(a.reduce((t, v, i) => t + (v - b[i]) ** 2, 0) / a.length);
function predict(train, x, baseRow) {
    const W = ridge(train, 4), xs = [1, ...x];
    const lin = new Array(NV).fill(0); for (let a = 0; a < 17; a++) for (let v = 0; v < NV; v++) lin[v] += xs[a] * W[a][v];
    const near = train.map(p => ({ p, w: Math.exp(-(rms(p.x, x) ** 2) / (2 * 0.16 ** 2)) })).sort((a, b) => b.w - a.w).slice(0, 8);
    const ws = near.reduce((t, n) => t + n.w, 0) || 1, knn = new Array(NV).fill(0);
    near.forEach(n => n.p.y.forEach((v, i) => knn[i] += v * n.w / ws));
    return lin.map((l, i) => { let r = 0.5 * l + 0.5 * knn[i]; if (baseRow) r = 0.4 * baseRow[i] + 0.6 * r; return Math.max(-1, Math.min(1, r * 1.15)); });
}
// 3. validation: leave one ideology out, predict its row from its axes
let sgn = 0, sgnN = 0, mae = 0, cor = 0;
pairs.forEach((p, k) => {
    const pr = predict(pairs.filter((_, j) => j !== k), p.x, null);
    p.y.forEach((v, i) => { mae += Math.abs(v - pr[i]); if (Math.abs(v) >= 0.4) { sgnN++; if (Math.sign(v) === Math.sign(pr[i]) && Math.abs(pr[i]) >= 0.1) sgn++; } });
    const ma = p.y.reduce((a, b) => a + b) / NV, mb = pr.reduce((a, b) => a + b) / NV; let n = 0, da = 0, db = 0;
    p.y.forEach((v, i) => { n += (v - ma) * (pr[i] - mb); da += (v - ma) ** 2; db += (pr[i] - mb) ** 2; }); cor += n / Math.sqrt(da * db || 1);
});
console.log(`pairs ${pairs.length}; leave-one-out: mean abs error ${(mae / pairs.length / NV).toFixed(3)}, mean correlation ${(cor / pairs.length).toFixed(3)}, sign right on ${(100 * sgn / sgnN).toFixed(1)}% of strong stances`);

// 4. every entity
const idesById = Object.fromEntries(ides.map(i => [i.id, i]));
const out = [];
ents.forEach(e => {
    const x = e.vector.map(v => (v - 50) / 50);
    const bp = pairById[e.base];
    const row = predict(pairs, x, bp ? bp.y : null).map(v => Math.abs(v) < 0.12 ? 0 : Math.round(v * 100));
    const o = { i: e.id, n: e.name, t: e.type, e: e.era === 'Historical' ? 'Historical' : 'Contemporary', s: row };
    if (e.cc) o.c = e.cc; if (e.iso) o.iso = e.iso; if (e.wiki) o.w = e.wiki;
    out.push(o);
});

// 5. media: copy what HyperAxes has, with its per-file credits
const credits = J(path.join(ha, 'public/credits.json')), mediaOut = path.join(root, 'media'), have = {};
// pictures fetched earlier by tools/fetch_entity_media.js (kept, never overwritten by HyperAxes ones)
const extraFile = path.join(mediaOut, 'credits.json'), extra = fs.existsSync(extraFile) ? J(extraFile) : {};
['figures', 'flags', 'parties'].forEach(d => fs.mkdirSync(path.join(mediaOut, d), { recursive: true }));
Object.entries(credits).forEach(([id, c]) => {
    const src = path.join(ha, 'public', c.file);
    if (!fs.existsSync(src)) return;
    const dst = path.join(mediaOut, c.file.replace(/^\/media\//, ''));
    fs.copyFileSync(src, dst); have[id] = c.file.replace(/^\//, '');
});
Object.entries(extra).forEach(([id, c]) => { if (!have[id] && fs.existsSync(path.join(root, c.file))) { have[id] = c.file; credits[id] = c; } });
const missing = [];
out.forEach(o => { if (have[o.i]) o.m = have[o.i]; else missing.push({ id: o.i, name: o.n, type: o.t, wiki: o.w || '' }); });
const creditsOut = {}; Object.keys(have).forEach(id => { const c = credits[id]; creditsOut[id] = { file: have[id], source: c.source, commons: c.commons, license: c.license, author: c.author }; });
fs.writeFileSync(path.join(mediaOut, 'credits.json'), JSON.stringify(creditsOut));
fs.writeFileSync(path.join(root, 'tools/entity_media_missing.json'), JSON.stringify(missing, null, 1));

fs.writeFileSync(path.join(root, 'entities.js'), '// Generated by tools/build_entities.js from the HyperAxes database (kiatheprogrammr/Hyperaxes). Do not edit by hand.\n' +
    '// i id, n name, t type (figure|party|nation|house|body), e era, c country code, iso map code, w wiki title, m picture,\n' +
    '// s score from -100 to +100 for each value, in the order of HV_ENTITY_VALUES.\n' +
    'const HV_ENTITY_VALUES = ' + JSON.stringify(V) + ';\nconst HV_ENTITIES = [\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n];\n');
fs.writeFileSync(path.join(root, 'world_data.js'), '// Offline world map (HyperAxes): country outlines by ISO code and the region of each country.\nconst HV_WORLD = ' +
    JSON.stringify({ paths: J(path.join(ha, 'src/worldPaths.json')), regions: J(path.join(ha, 'src/worldRegions.json')) }) + ';\n');
const bt = fs.readFileSync(path.join(ha, 'src/books.ts'), 'utf8');
const body = bt.slice(bt.indexOf('{'), bt.indexOf('};') + 1);
const books = Function('return ' + body)(); const linkFn = (bt.match(/bookLink[^\n]*\n?[^\n]*/) || [''])[0];
fs.writeFileSync(path.join(root, 'books.js'), '// One representative work per figure [title, year] (HyperAxes).\nconst HV_BOOKS = ' + JSON.stringify(books) + ';\n');
const c = {}; out.forEach(o => c[o.t] = (c[o.t] || 0) + 1);
console.log('entities', out.length, c, '| with picture', out.length - missing.length, '| without', missing.length, '| books', Object.keys(books).length);
