// Hypervalues 4.2: takes over the bettervalues 4.4 changes (values, ideologies, icons) and rewires the question tree.
//   node tools/update_4_2.js <path to a bettervalues checkout>
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const bvRoot = path.resolve(process.argv[2] || path.join(root, '..', 'bv'));

function loadConsts(file, extra) {
    const ctx = Object.assign({ console }, extra || {});
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(file, 'utf8').replace(/^const /gm, 'var '), ctx, { filename: file });
    return ctx;
}
const hv = loadConsts(path.join(root, 'data.js'));
const bv = loadConsts(path.join(bvRoot, 'data.js'));
const tr = loadConsts(path.join(bvRoot, 'translations.js'));

// ---- bettervalues texts -------------------------------------------------------------------------------------------
const en = tr.TRANSLATIONS.en;
const ideoText = en.descriptions, valueTexts = en.descriptions;
if (!ideoText.Owenism || !valueTexts.circulus) throw new Error('bettervalues texts not found');

const NEW_VALUES = [
    ['economics', 'national_distributism', 'National Distributism'],
    ['economics', 'social_credit', 'Social Credit'],
    ['economics', 'cyberunionism', 'Cyberunionism'],           // needed by FALGSC (added in bettervalues 4.3)
    ['resource_management', 'circulus', 'Circulus'],
    ['authority', 'parliamentary_democracy', 'Parliamentary Democracy'],
    ['authority', 'semi_presidential_democracy', 'Semi-Presidential Democracy'],
    ['authority', 'presidential_democracy', 'Presidential Democracy'],
    ['authority', 'kratocracy', 'Kratocracy'],
    ['authority', 'noocracy', 'Noocracy'],
    ['foreign', 'neo_colonialism', 'Neo-Colonialism']
];
const REPLACED_ICONS = ['ghent_system', 'suzerainty', 'cybernetic_socialism', 'hierarchical_communism', 'polycentrism', 'retributivism', 'patchwork'];
const NEW_IDEOLOGIES = ['Monarcho-Syndicalism', 'Lerouxism', 'Neo-Crapitalism', 'Chilean National Socialism', 'Combinationism',
    'Czechoslovak National Socialism', 'Veblenism', 'Barracks Communism', 'Ho Chi Minh Thought',
    'Fully Automated Luxury Gay Space Communism', 'Neozapatism', 'Owenism'];
const REMOVED_IDEOLOGIES = ['Revolutionary Nationalism'];
const FACTOR = { 2: 0.85, 3: 0.7 };
const DEMOCRACIES = ['parliamentary_democracy', 'semi_presidential_democracy', 'presidential_democracy'];

// ---- values -------------------------------------------------------------------------------------------------------
const rm = hv.resultsMapping, descriptions = hv.descriptions, iconSources = hv.iconSources;
delete rm.authority.representative_democracy;
delete descriptions.representative_democracy;
delete iconSources.representative_democracy;
NEW_VALUES.forEach(([cat, id, name]) => {
    rm[cat][id] = name;
    if (valueTexts[id]) descriptions[id] = valueTexts[id];
});
[...NEW_VALUES.map(v => v[1]), ...REPLACED_ICONS].forEach(id => { if (bv.iconSources[id] !== undefined) iconSources[id] = bv.iconSources[id]; });

const categoryOf = {}, lower = {};
Object.keys(rm).forEach(c => Object.keys(rm[c]).forEach(v => { categoryOf[v] = c; lower[v.toLowerCase()] = v; }));

// ---- icons --------------------------------------------------------------------------------------------------------
let copied = 0;
[...NEW_VALUES.map(v => v[1]), ...REPLACED_ICONS].forEach(id => {
    const cat = Object.keys(bv.categoryValues).find(c => bv.categoryValues[c].includes(id));
    const from = cat && path.join(bvRoot, 'icons', cat, id + '.svg');
    if (from && fs.existsSync(from)) {
        fs.mkdirSync(path.join(root, 'icons', categoryOf[id] || cat), { recursive: true });
        fs.copyFileSync(from, path.join(root, 'icons', categoryOf[id] || cat, id + '.svg')); copied++;
    } else console.log('no icon in bettervalues for', id);
});
const oldIcon = path.join(root, 'icons', 'authority', 'representative_democracy.svg');
if (fs.existsSync(oldIcon)) fs.unlinkSync(oldIcon);

// ---- representative_democracy -> the three new democracies ---------------------------------------------------------
Object.keys(hv.ideologyScores).forEach(label => {
    const text = hv.ideologyScores[label];
    if (!text.includes('representative_democracy:')) return;
    const bvAuth = bv.ideologies[label] && [].concat(bv.ideologies[label].authority || []).filter(v => DEMOCRACIES.includes(v));
    hv.ideologyScores[label] = text.split('|').flatMap(part => {
        if (!part.startsWith('representative_democracy:')) return [part];
        const x = Number(part.split(':')[1]);
        const targets = x > 0 && bvAuth && bvAuth.length ? bvAuth : DEMOCRACIES;
        // three values now share the stance one value held: weaker each, so they do not crowd out other stances
        const each = targets.length > 1 ? Math.round(x * FACTOR[targets.length] * 100) / 100 : x;
        return targets.map(v => v + ':' + each);
    }).join('|');
});
const newLabelMapping = {};
Object.keys(hv.labelMapping).forEach(key => {
    const label = hv.labelMapping[key];
    if (REMOVED_IDEOLOGIES.includes(label)) return;
    newLabelMapping[key.split('|').map(v => v === 'representative_democracy' ? 'parliamentary_democracy' : v).join('|')] = label;
});
Object.keys(hv.ideologyScores).forEach(l => { if (REMOVED_IDEOLOGIES.includes(l)) delete hv.ideologyScores[l]; });
REMOVED_IDEOLOGIES.forEach(l => { delete hv.descriptions[l]; delete hv.labelColors[l]; });
Object.keys(hv.ideologyGroups).forEach(g => { hv.ideologyGroups[g] = hv.ideologyGroups[g].filter(l => !REMOVED_IDEOLOGIES.includes(l)); });

// ---- new ideologies -----------------------------------------------------------------------------------------------
const CAT_ORDER = ['economics', 'resource_management', 'culture', 'authority', 'nation', 'foreign', 'technology', 'social_control', 'territorial_organization'];
const unknown = [];
NEW_IDEOLOGIES.forEach(label => {
    const rec = bv.ideologies[label];
    if (!rec) throw new Error('missing in bettervalues: ' + label);
    const scores = [], first = [];
    CAT_ORDER.forEach(cat => {
        const list = [].concat(rec[cat] || []);
        list.forEach((raw, i) => {
            const id = categoryOf[raw] ? raw : lower[String(raw).toLowerCase()];
            if (!id) { unknown.push(label + ': ' + raw); return; }
            scores.push(id + ':' + (list.length === 1 || i === 0 ? 1 : 0.8));
            if (i === 0) first.push(id);
        });
    });
    let key = first.join('|');
    while (newLabelMapping[key]) key += '|' + first[0];
    newLabelMapping[key] = label;
    hv.ideologyScores[label] = scores.join('|');
    hv.labelColors[label] = rec.color;
    if (ideoText[label]) hv.descriptions[label] = ideoText[label]; else console.log('no description for', label);
    (hv.ideologyGroups[rec.group] = hv.ideologyGroups[rec.group] || []).push(label);
});
// ---- new values for ideologies Hypervalues already has: take bettervalues' assignment ----------------------------------
const addStance = (label, value, stance) => {
    const parts = (hv.ideologyScores[label] || '').split('|').filter(p => p && !p.startsWith(value + ':'));
    hv.ideologyScores[label] = parts.concat(value + ':' + stance).join('|');
};
Object.keys(bv.ideologies).forEach(label => {
    if (!hv.ideologyScores[label] || NEW_IDEOLOGIES.includes(label)) return;
    NEW_VALUES.forEach(([cat, id]) => {
        const list = [].concat(bv.ideologies[label][cat] || []);
        if (list.includes(id)) addStance(label, id, list.length === 1 ? 1 : 0.8);
    });
});
// bettervalues lists no ideology for these four values, but every value the quiz can end on needs a holder (check_scoring.js):
// the closest existing ideologies hold them with a moderate stance (Hypervalues' own assignment).
[['Social Distributism', 'social_credit', 0.5], ['Burgundian System', 'kratocracy', 0.5], ['Evolianism', 'noocracy', 0.5], ['Tridemism', 'noocracy', 0.4]]
    .forEach(([label, id, stance]) => addStance(label, id, stance));

// descriptions that name the removed value in a reason: name the three democracies instead
const DEM_NAMES = DEMOCRACIES.map(v => hv.resultsMapping.authority[v]);
Object.keys(hv.descriptions).forEach(label => {
    hv.descriptions[label] = hv.descriptions[label].replace(/\(against Representative Democracy\)/g, '(against ' + DEM_NAMES.join('; ') + ')');
});

if (unknown.length) console.log('values unknown to Hypervalues (skipped):', unknown.join(', '));
hv.labelMapping = newLabelMapping;

// ---- write data.js ------------------------------------------------------------------------------------------------
let text = fs.readFileSync(path.join(root, 'data.js'), 'utf8');
['resultsMapping', 'ideologyGroups', 'labelMapping', 'labelColors', 'descriptions', 'ideologyScores', 'iconSources'].forEach(name => {
    const start = text.indexOf('const ' + name + ' =');
    const end = text.indexOf('\n};', start) + 3;
    if (start < 0 || end < 3) throw new Error('block not found: ' + name);
    text = text.slice(0, start) + 'const ' + name + ' = ' + JSON.stringify(hv[name], null, 4) + ';' + text.slice(end);
});
fs.writeFileSync(path.join(root, 'data.js'), text);

// ---- ideology_scores.json: same stances and definitions as data.js -----------------------------------------------------
const jsonPath = path.join(root, 'ideology_scores.json');
const copy = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
REMOVED_IDEOLOGIES.forEach(l => { delete copy[l]; });
Object.keys(hv.ideologyScores).forEach(label => {
    copy[label] = Object.assign(copy[label] || {}, { d: hv.descriptions[label], s: hv.ideologyScores[label] });
});
fs.writeFileSync(jsonPath, '{\n' + Object.keys(copy).map(k => JSON.stringify(k) + ':' + JSON.stringify(copy[k])).join(',\n') + '\n}\n');

// ---- question tree ------------------------------------------------------------------------------------------------
const treeFile = path.join(root, 'questions_tree.json');
const tree = JSON.parse(fs.readFileSync(treeFile, 'utf8'));
const find = id => { for (const c of Object.keys(tree)) { const n = tree[c].find(x => x.id === id); if (n) return [c, n]; } throw new Error('node ' + id); };
const addLeaf = (cat, id) => { if (!tree[cat].some(n => n.id === id)) tree[cat].push({ id }); };
const addOption = (nodeId, option) => { const [cat, n] = find(nodeId); n.options.push(option); addLeaf(cat, option.next); };

// a1: "Elected representatives" now asks which executive system
const [aCat, a1] = find('a1');
a1.options[0].text = 'Elected representatives and a constitution, with an elected parliament or president';
a1.options[0].next = 'a_elected';
tree.authority.splice(tree.authority.findIndex(n => n.id === 'a1') + 1, 0, {
    id: 'a_elected', text: 'How should executive power be distributed?', options: [
        { text: 'The parliament holds executive power, and the head of state is ceremonial', next: 'parliamentary_democracy' },
        { text: 'An elected president holds power alongside a separate head of government', next: 'semi_presidential_democracy' },
        { text: 'The president holds all executive power, as head of state and head of government', next: 'presidential_democracy' }]
});
DEMOCRACIES.forEach(v => addLeaf('authority', v));
tree.authority = tree.authority.filter(n => n.id !== 'representative_democracy');
addOption('a_single', { text: 'A ruler whose right comes from physical strength and prowess proven in combat', next: 'kratocracy' });
addOption('a_qualified', { text: 'Philosophical wisdom, moral virtue and devotion to truth', next: 'noocracy' });
addOption('e_spread', { text: 'Tariffs and import limits that protect local family businesses from global corporations', next: 'national_distributism' });
addOption('e_floor', { text: 'A national dividend paid to all consumers, closing the gap between prices and incomes', next: 'social_credit' });
addOption('e_workers', { text: 'Local planning with computers and artificial intelligence, run by unions', next: 'cyberunionism' });
addOption('r_other', { text: 'Human waste, as fertiliser to raise crop yields and feed more people', next: 'circulus' });
addOption('f_power', { text: 'Using cultural and corporate power to export its culture and enrich its companies abroad', next: 'neo_colonialism' });
fs.writeFileSync(treeFile, JSON.stringify(tree, null, 2) + '\n');

const stale = JSON.stringify(tree).includes('representative_democracy');
console.log(`icons copied ${copied}; ideologies ${Object.keys(hv.ideologyScores).length}; tree still mentions representative_democracy: ${stale}`);
