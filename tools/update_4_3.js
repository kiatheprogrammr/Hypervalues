// Hypervalues 4.3:  node tools/build_entities.js ../Hyperaxes && node tools/update_4_3.js   (safe to run twice)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), write = (f, t) => fs.writeFileSync(path.join(root, f), t);
function edit(f, from, to, mark) { const t = read(f); if (t.includes(mark || to)) return; if (!t.includes(from)) throw new Error(f + ': anchor not found: ' + from.slice(0, 60)); write(f, t.replace(from, to)); }
const IDS = ['ent-figures', 'ent-parties', 'ent-nations', 'ent-bodies', 'ent-map', 'ent-reading'];
const DIVS = IDS.map(i => `        <div id="${i}" class="ins-section ent-section" style="display: none;"></div>\n`).join('');
const SCRIPTS = '    <script src="entities.js"></script>\n    <script src="world_data.js"></script>\n    <script src="books.js"></script>\n    <script src="entity_match.js"></script>\n';
const CALL = `HVEntities.renderAll({ figures: 'ent-figures', parties: 'ent-parties', nations: 'ent-nations', bodies: 'ent-bodies', map: 'ent-map', reading: 'ent-reading' }, ANS);`;

// results page
edit('results.html', '        <div id="ideology-map" class="ins-section" style="display: none;"></div>\n', '        <div id="ideology-map" class="ins-section" style="display: none;"></div>\n' + DIVS, 'id="ent-figures"');
edit('results.html', '    <script src="scoring.js"></script>\n', '    <script src="scoring.js"></script>\n' + SCRIPTS, 'entity_match.js');
edit('results.html', "['explain-panel', 'radar-panel', 'map-panel', 'ideology-map'].forEach(id => { byId(id).style.display = 'none'; });\n\n            const touched",
    "['explain-panel', 'radar-panel', 'map-panel', 'ideology-map', " + IDS.map(i => `'${i}'`).join(', ') + "].forEach(id => { byId(id).style.display = 'none'; });\n\n            const touched", "'ent-figures', 'ent-parties'");
edit('results.html', "                HV3DMap.render(byId('ideology-map'), { answers, selected: best.label });\n",
    "                HV3DMap.render(byId('ideology-map'), { answers, selected: best.label });\n                " + CALL.replace('ANS', 'answers') + "\n", 'HVEntities.renderAll');
edit('results.html', '<span class="version-text">v4.0</span>', '<span class="version-text">v4.3</span>');
edit('theme.js', "ver.textContent = 'v4.0'", "ver.textContent = 'v4.3'");
['theme.js', 'index.html'].forEach(f => edit(f, 'style-hv.css?v=4.21.1', 'style-hv.css?v=4.3'));

// shared result page
edit('shared.html', '        <div id="map-panel" class="ins-section"></div>\n', '        <div id="map-panel" class="ins-section"></div>\n' + DIVS.replace(/ style="display: none;"/g, ''), 'id="ent-figures"');
edit('shared.html', '    <script src="scoring.js"></script>\n', '    <script src="scoring.js"></script>\n' + SCRIPTS, 'entity_match.js');
edit('shared.html', "const PANELS = ['results-panel', 'values-container', 'explain-panel', 'radar-panel', 'map-panel'];", "const PANELS = ['results-panel', 'values-container', 'explain-panel', 'radar-panel', 'map-panel', " + IDS.map(i => `'${i}'`).join(', ') + "];", "'ent-figures'");
edit('shared.html', "            if (typeof fitNames === 'function') fitNames();\n", "            if (ranked.length) " + CALL.replace('ANS', 'shared') + "\n            if (typeof fitNames === 'function') fitNames();\n", 'HVEntities.renderAll');

// style
const CSS = `
/* 4.3: closest figures, parties, nations, houses and bodies, compatibility map, further reading */
.ent-section { padding: 20px; margin-top: 16px; }
.ent-top { display: flex; align-items: center; gap: 14px; background: var(--surface-2, var(--accent-soft)); border-radius: 16px; padding: 12px 14px; margin: 8px 0; }
.ent-top > div { flex: 1; min-width: 0; } .ent-top b { font-size: 1.15em; }
.ent-media { flex: none; display: inline-grid; place-items: center; border-radius: 10px; object-fit: contain; border: 1.5px solid transparent; font-family: ui-monospace, monospace; font-weight: 600; }
.ent-media.ent-figure { border-radius: 50%; object-fit: cover; } .ent-media.ent-nation { border-radius: 4px; }
.ent-ring { flex: none; display: inline-grid; place-items: center; border-radius: 50%; position: relative; }
.ent-ring::before { content: ""; position: absolute; inset: 7px; border-radius: 50%; background: var(--card-bg); }
.ent-ring b { position: relative; font-size: 0.95em; }
.ent-eyebrow, .ent-mono { font-family: ui-monospace, monospace; font-size: 0.74em; letter-spacing: 0.08em; text-transform: uppercase; color: var(--hv-green, var(--text-dim)); display: block; margin: 14px 0 6px; }
.ent-mono { display: inline; margin: 0; letter-spacing: 0.02em; text-transform: none; color: var(--text-dim); }
.ent-hint { color: var(--text-dim); font-size: 0.9em; margin: 4px 0; }
.ent-why { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 28px; } .ent-why ul { margin: 4px 0; padding-left: 18px; } .ent-why li { margin: 4px 0; }
.ent-by3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.ent-by, .ent-book { display: flex; flex-direction: column; gap: 4px; background: var(--surface-2, var(--accent-soft)); border-radius: 14px; padding: 12px; color: inherit; text-decoration: none; min-width: 0; overflow-wrap: anywhere; }
.ent-by .ent-media { margin-bottom: 4px; }
.ent-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
.ent-chip { border: 1px solid var(--border-color); border-radius: 999px; padding: 6px 14px; background: transparent; color: var(--text-dim); font: inherit; font-size: 0.85em; cursor: pointer; }
button.ent-chip[aria-pressed="true"] { background: var(--accent-primary); color: var(--bg-color); border-color: transparent; }
.ent-worldmap { width: 100%; height: auto; max-height: 420px; background: transparent; }
.ent-land { fill: var(--surface-2, var(--accent-soft)); stroke: var(--bg-color); stroke-width: 0.4; opacity: 0.55; } .ent-land.has { opacity: 1; cursor: pointer; }
.ent-legend { display: flex; align-items: center; gap: 4px; } .ent-legend i { width: 26px; height: 8px; display: inline-block; } .ent-legend .ent-mono { margin: 0 6px; }
.ent-note { min-height: 1.2em; } .ent-rank { display: grid; gap: 6px; margin-top: 8px; }
.ent-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: var(--surface-2, var(--accent-soft)); border: 1px solid transparent; border-radius: 12px; padding: 8px 12px; color: inherit; font: inherit; cursor: pointer; }
.ent-row.on { border-color: var(--focus-ring); } .ent-inl { display: inline-flex; align-items: center; gap: 10px; }
@media (max-width: 640px) { .ent-why, .ent-by3 { grid-template-columns: 1fr; } .ent-top { gap: 10px; } }
`;
const css = read('style-hv.css'); if (!css.includes('/* 4.3:')) write('style-hv.css', css + CSS);

// changelog
const ENTRY = `        <p class="description-box" style="margin-bottom:16px;">Figures, parties, nations, houses and bodies, their pictures, the compatibility map and the further reading come from <a href="https://github.com/kiatheprogrammr/Hyperaxes" target="_blank" rel="noopener">HyperAxes</a>.</p>

        <div class="description-box">
            <h3>4.3 - 13.12.2026</h3>
            <ul>
                <li>Added the figure, party, nation, house and body database of <a href="https://github.com/kiatheprogrammr/Hyperaxes" target="_blank" rel="noopener">HyperAxes</a>: 165 figures, 313 parties and movements, 133 nations, 26 houses and 12 bodies, with their flags, portraits and emblems</li>
                <li>Every one of them now has a score from -1 to +1 on every value, estimated from the ideologies both projects share; a missing picture shows initials instead</li>
                <li>New results sections: figures, parties (active and historical), nations (active and historical), and houses and bodies closest to you, each with why it fits, where you differ, the closest by dimension and the furthest from you</li>
                <li>Added the compatibility map of present-day nations, with regional tabs, and further reading: one work by each of the figures nearest to your values</li>
                <li>The new sections also appear on shared result pages</li>
                <li>Credit to HyperAxes for the database, pictures, layout, map and book list</li>
            </ul>
        </div>

`;
edit('changelog.html', '        <div class="description-box">\n            <h3>4.21.1 - 29.11.2026</h3>', ENTRY + '        <div class="description-box">\n            <h3>4.21.1 - 29.11.2026</h3>', '<h3>4.3 - 13.12.2026</h3>');
console.log('Hypervalues 4.3 applied');
