// Hypervalues 4.3.1:  node tools/update_4_3_1.js   (safe to run twice)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), write = (f, t) => fs.writeFileSync(path.join(root, f), t);
function edit(f, from, to, mark) { const t = read(f); if (t.includes(mark || to)) return; if (!t.includes(from)) throw new Error(f + ': anchor not found: ' + from.slice(0, 50)); write(f, t.replace(from, to)); }
edit('theme.js', "['Ideologies', 'ideologies.html'], ['Compare', 'compare.html#m=i'],", "['Ideologies', 'ideologies.html'], ['Entities', 'entities.html'], ['Compare', 'compare.html#m=i'],");
edit('theme.js', "['Ideologies', 'ideologies.html'], ['Compare ideologies', 'compare.html#m=i'],", "['Ideologies', 'ideologies.html'], ['Entities', 'entities.html'], ['Compare ideologies', 'compare.html#m=i'],");
edit('theme.js', "ver.textContent = 'v4.3'", "ver.textContent = 'v4.3.1'");
edit('theme.js', 'style-hv.css?v=4.3\'', "style-hv.css?v=4.3.1'");
edit('index.html', 'style-hv.css?v=4.3"', 'style-hv.css?v=4.3.1"');
edit('results.html', '>v4.3</span>', '>v4.3.1</span>');
edit('index.html', '                <a class="discover-card" href="values.html">', '                <a class="discover-card" href="entities.html"><span class="discover-index">08</span><span class="discover-icon" aria-hidden="true">&#9733;</span><h3>Entities</h3><p>Every figure, party, nation, house and body.</p></a>\n                <a class="discover-card" href="values.html">', 'href="entities.html"');
edit('changelog.html', '        <div class="description-box">\n            <h3>4.3 - 13.12.2026</h3>', `        <div class="description-box">
            <h3>4.3.1 - 13.12.2026</h3>
            <ul>
                <li>Small fixes: the names of figures, parties, nations, houses and bodies were missing in the new results sections and are shown again</li>
                <li>Added the Entities page to the menu: all entities listed with search, type and era filters, their strongest stances, and how close each is to you</li>
            </ul>
        </div>

        <div class="description-box">
            <h3>4.3 - 13.12.2026</h3>`, '<h3>4.3.1 - 13.12.2026</h3>');
console.log('Hypervalues 4.3.1 applied');
