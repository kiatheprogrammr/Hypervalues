/* Closest figures, parties, nations, houses and bodies to your values, with why it fits, where you differ, the closest
   per dimension, the compatibility map and further reading. Needs data.js, scoring.js, entities.js, world_data.js, books.js.
   Layout and wording follow HyperAxes (kiatheprogrammr/Hyperaxes).
   Compatibility = 100 - the typical gap in points: for every value you added, |your answer - the entity's score| / 2 as a
   percentage, averaged with your stronger answers counting more. It is a distance measure, not a probability. */
const HVEntities = (function () {
    const IDX = {}; HV_ENTITY_VALUES.forEach((v, i) => { IDX[v] = i; });
    const DIMS = [
        ['Governance', ['authority', 'social_control', 'territorial_organization']],
        ['Economy', ['economics', 'resource_management']],
        ['Culture', ['culture', 'philosophy', 'technology', 'nation', 'foreign']]
    ];
    const KINDS = { figure: 'Figure', party: 'Party', nation: 'Nation', house: 'House', body: 'Body' };
    const COLORS = { figure: '#8fb7ff', party: '#7fd1b9', nation: '#f2c14e', house: '#e59aa8', body: '#b9a6ff' };
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

    // your answers as a flat list [{ value, index, category, agree }]
    function flat(answers) {
        const out = [];
        Object.keys(answers || {}).forEach(cat => (answers[cat] || []).forEach(a => {
            if (a.value in IDX) out.push({ value: a.value, index: IDX[a.value], category: cat, agree: Number(a.agree) || 0 });
        }));
        return out;
    }
    const band = s => s >= 90 ? 'Very close' : s >= 80 ? 'Close' : s >= 65 ? 'Moderate' : 'Distant';
    const gapOf = s => Math.round(100 - s);
    function score(list, it, subset) {
        let t = 0, w = 0;
        list.forEach(a => { if (subset && !subset.has(a.category)) return; const wi = Math.abs(a.agree) + 0.25; t += wi * Math.abs(a.agree - it.s[a.index] / 100); w += wi; });
        return w ? 100 - 50 * t / w : null;
    }
    function rank(answers) {
        const list = flat(answers);
        if (!list.length) return [];
        return HV_ENTITIES.map(it => ({ it, s: score(list, it) })).sort((a, b) => b.s - a.s || a.it.n.localeCompare(b.it.n));
    }
    const nameOf = a => HV.nameOf(a.category, a.value);

    // values you and the entity both back or both reject, and the values where you are furthest apart
    function explain(answers, it) {
        const list = flat(answers), st = a => it.s[a.index] / 100;
        const agree = list.filter(a => Math.abs(a.agree) >= 0.5 && Math.abs(st(a)) >= 0.35 && a.agree * st(a) > 0)
            .sort((x, y) => Math.abs(y.agree * st(y)) - Math.abs(x.agree * st(x))).slice(0, 3)
            .map(a => ({ name: nameOf(a), dir: a.agree > 0 ? 'support' : 'oppose' }));
        const differ = list.filter(a => Math.abs(a.agree - st(a)) >= 0.8).sort((x, y) => Math.abs(y.agree - st(y)) - Math.abs(x.agree - st(x))).slice(0, 3)
            .map(a => { const lab = v => v > 0.25 ? 'supports' : v < -0.25 ? 'opposes' : 'is neutral on'; const you = a.agree > 0.25 ? 'support' : a.agree < -0.25 ? 'oppose' : 'are neutral on';
                return { name: nameOf(a), you, them: lab(st(a)), gap: Math.round(Math.abs(a.agree - st(a)) * 50) }; });
        return { agree, differ };
    }
    function closestBy(answers, items) {
        if (!items.length) return null;
        const list = flat(answers), best = items[0], used = new Set([best.it.i]), by = [];
        DIMS.forEach(([dim, cats]) => {
            const subset = new Set(cats);
            if (!list.some(a => subset.has(a.category))) return;
            const c = items.filter(x => !used.has(x.it.i)).map(x => ({ it: x.it, s: score(list, x.it, subset) })).sort((a, b) => b.s - a.s)[0];
            if (c) { used.add(c.it.i); by.push({ dim, it: c.it, s: c.s }); }
        });
        return { best, by, far: items.slice(-3).reverse() };
    }
    function initials(n) { return n.replace(/\(.*?\)/g, '').split(/[\s–—-]+/).filter(w => /^[A-Za-zÀ-ž]/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'; }
    function media(it, size) {
        const col = COLORS[it.t], w = it.t === 'nation' ? Math.round(size * 1.4) : size;
        const tile = () => { const s = el('span', 'ent-media ent-' + it.t, initials(it.n)); s.style.cssText = `width:${w}px;height:${size}px;border-color:${col};color:${col};font-size:${size * 0.34}px`; return s; };
        if (!it.m) return tile();
        const img = el('img', 'ent-media ent-' + it.t); img.src = it.m; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
        img.style.cssText = `width:${w}px;height:${size}px`;
        img.onerror = () => img.replaceWith(tile());
        return img;
    }
    const ring = (v, size) => { const r = el('span', 'ent-ring'); r.style.cssText = `width:${size}px;height:${size}px;background:conic-gradient(var(--brand) ${v * 3.6}deg,var(--surface-2) 0)`; r.append(el('b', '', v.toFixed(0) + '%')); return r; };
    const sub = it => [it.t === 'party' || it.t === 'nation' ? (it.c || it.iso) : '', it.e].filter(Boolean).join(' · ');

    function why(answers, it) {
        const w = explain(answers, it), box = el('div', 'ent-why');
        const col = (head, rows, empty, fmt) => { const d = el('div'); d.append(el('span', 'ent-eyebrow', head));
            if (rows.length) { const ul = el('ul'); rows.forEach(r => { const li = el('li'); li.append(el('b', '', r.name), fmt(r)); ul.append(li); }); d.append(ul); } else d.append(el('p', 'ent-hint', empty)); return d; };
        box.append(col('Why it fits', w.agree, 'No strong shared stance; the match comes from many small agreements.', r => `: you both ${r.dir}`),
            col('Where you differ', w.differ, 'No value differs by 40 points or more.', r => `: you ${r.you}, it ${r.them} (${r.gap} pts)`));
        return box;
    }
    function panel(container, title, answers, items, tabs) {
        container.innerHTML = '';
        container.append(el('h2', 'ins-heading', title));
        const body = el('div'), show = i => {
            body.innerHTML = '';
            const list = tabs ? items.filter(x => tabs[i][1](x.it)) : items, c = closestBy(answers, list);
            if (!c) { body.append(el('p', 'ent-hint', 'Nothing in this group yet.')); return; }
            const top = el('div', 'ent-top'), who = el('div'); who.append(el('b', '', c.best.it.n), el('p', 'ent-hint', sub(c.best.it)));
            top.append(media(c.best.it, 72), who, ring(c.best.s, 64));
            body.append(top, el('p', 'ent-hint', `${band(c.best.s)} · typical gap ${gapOf(c.best.s)} points per value`), why(answers, c.best.it));
            if (c.by.length) { body.append(el('p', 'ent-eyebrow', 'Also close, by dimension'));
                const g = el('div', 'ent-by3'); c.by.forEach(x => { const d = el('div', 'ent-by'); d.append(media(x.it, 36), el('span', 'ent-mono', x.dim), el('b', '', x.it.n), el('span', 'ent-mono', x.s.toFixed(0) + '%')); g.append(d); }); body.append(g); }
            body.append(el('p', 'ent-eyebrow', 'Furthest from you'));
            const chips = el('p', 'ent-chips'); c.far.forEach(x => chips.append(el('span', 'ent-chip', x.it.n))); body.append(chips);
        };
        if (tabs) { const row = el('p', 'ent-chips'); tabs.forEach(([l], i) => { const b = el('button', 'ent-chip'); b.type = 'button'; b.textContent = l; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
            b.onclick = () => { row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); show(i); }; row.append(b); }); container.append(row); }
        container.append(body); show(0);
    }

    function worldMap(container, ranked) {
        container.innerHTML = '';
        container.append(el('h2', 'ins-heading', 'Compatibility map'));
        const REG = Object.keys(HV_WORLD.regions.vb), ISO = HV_WORLD.regions.r;
        const nat = ranked.filter(x => x.it.t === 'nation' && x.it.iso && x.it.e === 'Contemporary');
        const chips = el('p', 'ent-chips'), hint = el('p', 'ent-hint'), ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('class', 'ent-worldmap'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Compatibility map');
        const legend = el('p', 'ent-legend'), note = el('p', 'ent-note'), rankBox = el('div', 'ent-rank');
        legend.append(el('span', 'ent-mono', 'Less'));
        [0, 1, 2, 3, 4].forEach(b => { const i = el('i'); i.style.background = `color-mix(in srgb,var(--brand) ${20 + b * 17}%,var(--surface-2))`; legend.append(i); });
        legend.append(el('span', 'ent-mono', 'More compatible'));
        let reg = 'World', pick = '';
        const draw = () => {
            const view = nat.filter(n => reg === 'World' || ISO[n.it.iso] === reg), by = Object.fromEntries(view.map(n => [n.it.iso, n]));
            const lo = Math.min(...view.map(n => n.s)), hi = Math.max(...view.map(n => n.s)), bucket = s => hi === lo ? 4 : Math.min(4, Math.floor((s - lo) / (hi - lo) * 5));
            hint.innerHTML = ''; hint.append(view.length ? `${reg === 'World' ? 'Worldwide' : 'In ' + reg}, the present-day country closest to you is ` : 'No country data for this region.');
            if (view.length) { hint.append(el('b', '', view[0].it.n), ` at ${view[0].s.toFixed(0)}%.`); }
            svg.setAttribute('viewBox', HV_WORLD.regions.vb[reg].join(' ')); svg.innerHTML = '';
            Object.entries(HV_WORLD.paths).forEach(([c, d]) => {
                const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); const n = by[c]; p.setAttribute('class', n ? 'ent-land has' : 'ent-land');
                if (n) { p.style.fill = `color-mix(in srgb,var(--brand) ${20 + bucket(n.s) * 17}%,var(--surface-2))`; if (c === pick) p.style.stroke = 'var(--focus-ring)'; p.onclick = () => { pick = c; draw(); }; const t = document.createElementNS(ns, 'title'); t.textContent = `${n.it.n} ${n.s.toFixed(0)}%`; p.append(t); }
                svg.append(p);
            });
            note.textContent = by[pick] ? `${by[pick].it.n} · ${by[pick].s.toFixed(0)}% compatible` : '';
            rankBox.innerHTML = '';
            view.slice(0, 5).forEach((n, i) => { const b = el('button', 'ent-row' + (n.it.iso === pick ? ' on' : '')); b.type = 'button'; const l = el('span', 'ent-inl'); l.append(el('span', 'ent-mono', String(i + 1).padStart(2, '0')), media(n.it, 28), n.it.n); b.append(l, el('span', 'ent-mono', n.s.toFixed(0) + '%')); b.onclick = () => { pick = n.it.iso; draw(); }; rankBox.append(b); });
        };
        REG.forEach(r => { const b = el('button', 'ent-chip'); b.type = 'button'; b.textContent = r; b.setAttribute('aria-pressed', r === reg ? 'true' : 'false'); b.onclick = () => { reg = r; pick = ''; chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); draw(); }; chips.append(b); });
        container.append(chips, hint, svg, legend, note, rankBox); draw();
    }

    function reading(container, ranked) {
        container.innerHTML = '';
        const picks = ranked.filter(x => x.it.t === 'figure' && HV_BOOKS[x.it.i]).slice(0, 3);
        if (!picks.length) { container.style.display = 'none'; return; }
        container.style.display = '';
        container.append(el('h2', 'ins-heading', 'Further reading'), el('p', 'ent-hint', 'One work by each of the figures nearest to your values.'));
        const g = el('div', 'ent-by3');
        picks.forEach(({ it, s }, i) => { const [title, yr] = HV_BOOKS[it.i];
            const a = el('a', 'ent-book'); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.href = 'https://openlibrary.org/search?q=' + encodeURIComponent(title + ' ' + it.n);
            a.append(el('span', 'ent-mono', `${String(i + 1).padStart(2, '0')} · ${s.toFixed(0)}%`), el('b', '', title), el('span', 'ent-hint', `${it.n}, ${yr < 0 ? -yr + ' BCE' : yr}`)); g.append(a); });
        container.append(g);
    }

    // ids: figures, parties, nations, bodies, map, reading
    function renderAll(ids, answers) {
        const all = ['figures', 'parties', 'nations', 'bodies', 'map', 'reading'].map(k => document.getElementById(ids[k]));
        const ranked = rank(answers);
        all.forEach(n => { if (n) n.style.display = ranked.length ? '' : 'none'; });
        if (!ranked.length) return;
        const of = f => ranked.filter(x => f(x.it)), act = [['Active', e => e.e === 'Contemporary'], ['Historical', e => e.e === 'Historical']];
        panel(all[0], 'Figures closest to you', answers, of(e => e.t === 'figure'));
        panel(all[1], 'Parties closest to you', answers, of(e => e.t === 'party'), act);
        panel(all[2], 'Nations closest to you', answers, of(e => e.t === 'nation'), act);
        panel(all[3], 'Houses and bodies', answers, of(e => e.t === 'house' || e.t === 'body'), [['Houses', e => e.t === 'house'], ['Bodies', e => e.t === 'body']]);
        worldMap(all[4], ranked); reading(all[5], ranked);
    }
    return { rank, explain, closestBy, score, flat, renderAll, media, band };
})();
