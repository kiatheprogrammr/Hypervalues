// Hypervalues 4.21.1:  node tools/update_4_21_1.js   (safe to run twice: every step checks whether it was already applied)
//   - ideologies Korwinizm, Warsaw Positivism (Filip Wojcik), Social Credit Theory (Sw_nerd)
//   - values Decentralised Unitarism, Structuralism (Filip Wojcik), with icons and quiz options
//   - picture captions reduced to "Figure: Name" / "Party or movement: Name", no white bars around pictures
//   - phone fit and less lag (CSS, 3D map resolution), changelog entry, neovalues link
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const root = path.join(__dirname, '..');
const P = f => path.join(root, f);
const read = f => fs.readFileSync(P(f), 'utf8');
const write = (f, t) => fs.writeFileSync(P(f), t);

function edit(file, from, to) {
    const t = read(file);
    if (t.includes(to)) return console.log('already applied:', file);
    if (!t.includes(from)) throw new Error('text not found in ' + file + ': ' + from.slice(0, 60));
    write(file, t.replace(from, () => to));
}

// ---- 1. data -------------------------------------------------------------------------------------------------------
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(read('data.js').replace(/^const /gm, 'var '), ctx, { filename: 'data.js' });
const rm = ctx.resultsMapping;

const NEW_VALUES = [
    ['territorial_organization', 'decentralised_unitarism', 'Decentralised Unitarism',
        'A unitary state in which sovereignty stays with the national government, but most administration, spending and everyday decisions are handed down to local authorities. Unlike federalism, these local powers are delegated rather than constitutionally guaranteed, so the centre can in principle revise or withdraw them. It keeps one national law and one legal order while keeping government close to the people.'],
    ['philosophy', 'structuralism', 'Structuralism',
        'A philosophical approach holding that things, people and meanings are defined by the underlying structures and relations they belong to, not by their isolated nature or individual intentions. Developed in linguistics, anthropology and sociology by thinkers such as Saussure and Lévi-Strauss, it explains society and culture through systems of rules, signs, roles and institutions that shape individual choices.']
];

const NEW_IDEOLOGIES = [
    {
        label: 'Korwinizm', group: 'Reactionary', color: '#8b1a1a',
        desc: 'The ideology of the Polish politician Janusz Korwin-Mikke: radical economic liberalism and a minimal state combined with monarchism, social conservatism and open scepticism of democracy. It wants almost no taxes, regulation or welfare, a unitary Poland in which most power is left to local government, and a king or other non-democratic head of state in place of mass democratic politics.',
        scores: 'laissez_faire:1|flat_taxation:0.6|reactionaryism:1|absolute:0.5|semi_constitutional:0.5|minarchism:0.7|cultural_nationalism:0.6|individualism:0.7|Non_Interventionism:0.5|legal_moralism:0.5|decentralised_unitarism:1|rationalism:0.6|state_socialism:-1|parecon:-0.8|state_enterprise_revenue:-0.8|parliamentary_democracy:-0.7|semi_presidential_democracy:-0.7|presidential_democracy:-0.7|progressivism:-0.8',
        key: ['laissez_faire', 'flat_taxation', 'reactionaryism', 'absolute', 'cultural_nationalism', 'Non_Interventionism', 'legal_moralism', 'decentralised_unitarism']
    },
    {
        label: 'Warsaw Positivism', group: 'Liberal', color: '#d9a441',
        desc: 'A Polish intellectual movement that followed the failed January Uprising of 1863, led by writers such as Aleksander Świętochowski, Bolesław Prus and Eliza Orzeszkowa. It rejected armed insurrection and romantic nationalism in favour of "organic work" and "work at the foundations": education, science, economic modernisation and gradual social reform, with a secular, rationalist outlook and a civic duty to lift up the poor.',
        scores: 'paternalistic_capitalism:1|Progressive_Taxation:0.3|conservative_liberalism:1|secular_humanism:0.7|progressivism:0.5|constitutional:0.7|meritocracy:0.7|civic_nationalism:0.8|cultural_nationalism:0.5|communitarianism:0.4|pacifism:0.6|Non_Interventionism:0.4|industrialism:1|instrumentalism:0.5|civic_paternalism:0.6|positivism:1|empiricism:0.7|pragmatism:0.5|utilitarianism:0.5|rationalism:0.4|materialism:0.3|reactionaryism:-0.8|theocracy:-0.6',
        key: ['paternalistic_capitalism', 'Progressive_Taxation', 'conservative_liberalism', 'constitutional', 'civic_nationalism', 'pacifism', 'industrialism', 'civic_paternalism']
    },
    {
        label: 'Social Credit Theory', group: 'Centre-Left', color: '#2e8b57',
        desc: 'Douglas Social Credit is an economic ideology developed by C.H. Douglas that argues modern industrial economies inherently fail to distribute enough purchasing power to consumers to buy the total goods produced. To bridge this gap without causing inflation or relying on private bank debt, the theory proposes that the state issue debt-free money directly to citizens as a "National Dividend" and subsidize retail prices through a "Just Price" mechanism. Ultimately, it seeks to decentralize economic power, free individuals from compulsory wage labor as automation increases, and align financial systems with the real productive capacity of society',
        scores: 'social_credit:1|basic_income_capitalism:0.5|organic_democracy:0.4|technocracy:0.3|communitarianism:0.5|individualism:0.4|Non_Interventionism:0.3|post_industrialism:0.6|industrialism:0.4|subsidiarity:0.6|pragmatism:0.4|empiricism:0.3|laissez_faire:-0.8|state_socialism:-0.5|corporatocracy:-0.7',
        key: ['social_credit', 'organic_democracy', 'communitarianism', 'Non_Interventionism', 'post_industrialism', 'subsidiarity']
    }
];
// every value needs a holder (check_scoring.js): Structuralism also goes to Eurocommunism
const EXTRA_STANCES = [['Eurocommunism', 'structuralism', 0.5]];

if (rm.philosophy.structuralism) console.log('data already applied');
else {
    const categoryOf = {};
    NEW_VALUES.forEach(([cat, id, name, text]) => {
        rm[cat][id] = name; ctx.descriptions[id] = text; ctx.iconSources[id] = ''; categoryOf[id] = cat;
    });
    Object.keys(rm).forEach(c => Object.keys(rm[c]).forEach(v => { categoryOf[v] = c; }));
    NEW_IDEOLOGIES.forEach(it => {
        it.scores.split('|').forEach(p => { const id = p.split(':')[0]; if (!categoryOf[id]) throw new Error(it.label + ': unknown value ' + id); });
        let key = it.key.join('|');
        while (ctx.labelMapping[key]) key += '|' + it.key[0];
        ctx.labelMapping[key] = it.label;
        ctx.ideologyScores[it.label] = it.scores;
        ctx.labelColors[it.label] = it.color;
        ctx.descriptions[it.label] = it.desc;
        ctx.ideologyGroups[it.group].push(it.label);
    });
    EXTRA_STANCES.forEach(([label, id, stance]) => {
        if (!ctx.ideologyScores[label]) throw new Error('missing ideology ' + label);
        ctx.ideologyScores[label] += '|' + id + ':' + stance;
    });

    let text = read('data.js');
    ['resultsMapping', 'ideologyGroups', 'labelMapping', 'labelColors', 'descriptions', 'ideologyScores', 'iconSources'].forEach(name => {
        const start = text.indexOf('const ' + name + ' =');
        const end = text.indexOf('\n};', start) + 3;
        if (start < 0 || end < 3) throw new Error('block not found: ' + name);
        text = text.slice(0, start) + 'const ' + name + ' = ' + JSON.stringify(ctx[name], null, 4) + ';' + text.slice(end);
    });
    write('data.js', text);

    const copy = JSON.parse(read('ideology_scores.json'));
    Object.keys(ctx.ideologyScores).forEach(label => {
        copy[label] = Object.assign(copy[label] || {}, { d: ctx.descriptions[label], s: ctx.ideologyScores[label] });
    });
    write('ideology_scores.json', '{\n' + Object.keys(copy).map(k => JSON.stringify(k) + ':' + JSON.stringify(copy[k])).join(',\n') + '\n}\n');

    // quiz tree: a leaf and an option for each new value
    const tree = JSON.parse(read('questions_tree.json'));
    const addOption = (cat, nodeId, option) => {
        tree[cat].find(n => n.id === nodeId).options.push(option);
        if (!tree[cat].some(n => n.id === option.next)) tree[cat].push({ id: option.next });
    };
    addOption('territorial_organization', 'to_small', { text: 'One unitary state that keeps sovereignty and one set of laws, but hands most administration and spending to local governments without constitutionally guaranteeing their powers', next: 'decentralised_unitarism' });
    addOption('philosophy', 'p_real', { text: 'Things are defined by their relations: underlying structures of language, society and culture, not isolated individuals, shape what exists and what it means', next: 'structuralism' });
    write('questions_tree.json', JSON.stringify(tree, null, 2) + '\n');

    // icons in the style of the existing ones
    const icon = (bg, fg, body) => `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<svg width="1000" height="1000" viewBox="0 0 264.58333 264.58333" version="1.1" xmlns="http://www.w3.org/2000/svg">\n  <g>\n    <circle style="fill:${bg}" cx="132.29167" cy="132.29167" r="125.37917" />\n    <circle style="fill:none;stroke:${fg};stroke-width:5.2916666" cx="132.29167" cy="132.29167" r="125.37917" />\n${body}\n  </g>\n</svg>\n`;
    const line = (fg, a, b, w) => `    <path style="fill:none;stroke:${fg};stroke-width:${w};stroke-linecap:round" d="M ${a} L ${b}" />`;
    const dot = (fg, x, y, r) => `    <circle style="fill:${fg}" cx="${x}" cy="${y}" r="${r}" />`;
    const hub = [[70, 70], [194, 70], [70, 194], [194, 194]];
    write('icons/territorial_organization/decentralised_unitarism.svg', icon('#12233a', '#60a5fa', [
        ...hub.map(([x, y]) => line('#60a5fa', '132,132', x + ',' + y, 6)), dot('#60a5fa', 132, 132, 24), ...hub.map(([x, y]) => dot('#93c5fd', x, y, 15))].join('\n')));
    const net = [[132, 56], [64, 176], [200, 176], [132, 130]];
    const edges = [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]];
    write('icons/philosophy/structuralism.svg', icon('#0d2b22', '#34d399', [
        ...edges.map(([a, b]) => line('#34d399', net[a].join(','), net[b].join(','), 5)), ...net.map(([x, y]) => dot('#6ee7b7', x, y, 14))].join('\n')));

    cp.execFileSync('node', [P('tools/build_matrix.js')], { stdio: 'inherit' });
}

// ---- 2. picture captions and pictures without white bars -------------------------------------------------------------
edit('pictures.js', "    function list(label) {",
    "    // the caption only names the picture: strip words such as \"portrait\", \"emblem\", \"logo\" and years; the credit stays in the link and its tooltip\n" +
    "    function cleanName(p) {\n" +
    "        let n = String(p.caption || p.title || '').replace(/^Flag of (the )?/i, '');\n" +
    "        n = n.replace(/\\s+(portrait|emblem|logo|symbol|flag|photo)$/i, '').replace(/\\s+(19|20)\\d\\d$/, '');\n" +
    "        return n.trim() || p.title;\n" +
    "    }\n    function list(label) {");
edit('pictures.js', "img.loading = 'lazy';", "img.loading = 'lazy'; img.decoding = 'async';");
edit('pictures.js',
    "link.href = p.page; link.target = '_blank'; link.rel = 'noopener'; link.textContent = p.title;\n            cap.append((KIND[p.kind] || '') + ': ', link, `, ${p.author}, ${p.license}`);",
    "link.href = p.page; link.target = '_blank'; link.rel = 'noopener'; link.textContent = cleanName(p);\n            link.title = `${p.author}, ${p.license}`;\n            cap.append((KIND[p.kind] || '') + ': ', link);");

// ---- 3. phone fit, less lag, no white bars -------------------------------------------------------------------------
const CSS_MARK = '/* 4.21.1: phone fit, less lag, clean pictures */';
if (!read('style-hv.css').includes(CSS_MARK)) {
    write('style-hv.css', read('style-hv.css').replace(/\s*$/, '\n') + `
${CSS_MARK}
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
html, body { max-width: 100%; overflow-x: hidden; }
*, *::before, *::after { box-sizing: border-box; }
img, svg, video, iframe, canvas { max-width: 100%; }
a, button, label, input, select { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.main-container { width: 100%; max-width: 100%; }
h1, h2, h3, h4, p, li, a, figcaption, td, th { overflow-wrap: anywhere; }
pre, code { max-width: 100%; overflow-x: auto; white-space: pre-wrap; }
table { max-width: 100%; }

/* pictures take the size of the image itself: no coloured or white bars around it */
.hv-pictures figure { display: flex; flex-direction: column; align-items: center; background: none; }
.hv-pictures img { width: auto; max-width: 100%; height: auto; max-height: 200px; object-fit: contain; background: none; border-radius: 8px; display: block; }
.hv-pictures figcaption { text-align: center; opacity: .8; }

/* long pages only paint what is on screen */
.description-box, .hv-pictures figure { content-visibility: auto; contain-intrinsic-size: auto 240px; }

@media (max-width: 860px), (pointer: coarse) {
    * { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
    .hv-topbar { background: var(--bg-color); }
    body { animation: none; }
    #buttons.cards > .answer-card, #buttons.cards > button.answer-card { animation: none; filter: none; }
    .hv-ripple, .hv-pictures figure { box-shadow: none; }
}
@media (max-width: 700px) {
    .main-container { padding-left: 14px; padding-right: 14px; }
    h1 { font-size: clamp(1.6rem, 8vw, 2.2rem); }
    .button-container { flex-wrap: wrap; }
    .button-container > button, .button-container > a { max-width: 100%; }
    .hv-pictures figure { flex: 1 1 130px; max-width: 46%; }
    .hv-pictures img { max-height: 150px; }
}
`);
}
edit('ideology_map_3d.js', 'Math.min(devicePixelRatio || 1, 2)', "Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 2)");
['theme.js', 'index.html'].forEach(f => edit(f, 'style-hv.css?v=4.2', 'style-hv.css?v=4.21.1'));

// ---- 4. changelog ---------------------------------------------------------------------------------------------------
edit('changelog.html',
    'Took over latest updates from <a href="https://github.com/justaguy1091-bit/bettervalues" target="_blank" rel="noopener">bettervalues</a>.</p>',
    'Took over latest updates from <a href="https://neovalues.app" target="_blank" rel="noopener">neovalues</a>.</p>');
edit('changelog.html', '        <div class="description-box">\n            <h3>4.2 - 28.11.2026</h3>',
    `        <div class="description-box">
            <h3>4.21.1 - 29.11.2026</h3>
            <ul>
                <li>Added the following ideologies: Korwinizm, Warsaw Positivism (Credit to Filip Wojcik)</li>
                <li>Added the following values: Decentralised Unitarism, Structuralism (Credit to Filip Wojcik)</li>
                <li>Added the following ideology: Social Credit Theory, also known as Douglas Social Credit (Credit to 𝑺𝒘_𝒏𝒆𝒓𝒅)</li>
                <li>Saved: your values are kept when you clear them, and you can save a set at any time.</li>
                <li>Everything now fits the phone screen without zooming out, and pages load and scroll with less lag</li>
                <li>Cleaner logos and images, without white bars around them</li>
            </ul>
        </div>

        <div class="description-box">
            <h3>4.2 - 28.11.2026</h3>`);
console.log('Hypervalues 4.21.1 applied');
