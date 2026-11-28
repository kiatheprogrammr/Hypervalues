// Downloads real, freely licensed pictures from Wikimedia Commons for every ideology in tools/pictures_manifest.txt
// (figures, party emblems, flags). Nothing is generated: each picture is an existing Commons file, saved with its
// author, licence and page so the site can credit it.
//   node tools/fetch_pictures.js              all ideologies (about 600 pictures, 5 to 10 minutes, resumable)
//   node tools/fetch_pictures.js --only "Gaullism"   one ideology
//   node tools/fetch_pictures.js --max 2      at most 2 pictures per ideology (default 3)
// Needs Node 18+ and internet access to commons.wikimedia.org. Writes pictures/*.jpg|png, pictures/pictures_data.js
// and pictures/ATTRIBUTION.md. Only files under a free licence are used (public domain, CC0, CC BY, CC BY-SA, GFDL).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'pictures');
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : null; };
const only = opt('only'), MAX = Number(opt('max') || 3), WIDTH = 480;
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'Hypervalues-picture-fetcher/4.2 (https://github.com/hyperzen2773/Hypervalues)';
const FREE = /^(cc0|cc[- ]by|public domain|pd|no restrictions|gfdl|attribution)/i;
const NOT_FREE = /non-free|fair use|all rights reserved|copyrighted|no known|unknown/i;
const BAD_TITLE = /grave|tomb|stamp|statue|coin|banknote|poster of|cartoon|caricature|logo of the wikimedia/i;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
const strip = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const manifest = {};
fs.readFileSync(path.join(__dirname, 'pictures_manifest.txt'), 'utf8').split(/\r?\n/).forEach(line => {
    if (!line.trim() || line.startsWith('#')) return;
    const at = line.indexOf(' =');
    const label = line.slice(0, at).trim();
    manifest[label] = line.slice(at + 2).split('|').map(x => x.trim()).filter(Boolean).map(x => ({ kind: x[0], query: x.slice(2).trim() }));
});

const cacheFile = path.join(dir, '.cache.json');
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
async function api(params) {
    const url = API + '?' + new URLSearchParams({ format: 'json', origin: '*', ...params });
    for (let attempt = 0; attempt < 4; attempt++) {
        const res = await fetch(url, { headers: { 'User-Agent': UA } });
        if (res.ok) return res.json();
        await sleep(1500 * (attempt + 1));
    }
    throw new Error('Commons API failed: ' + url);
}
async function search(query) {
    if (cache[query]) return cache[query];
    const data = await api({
        action: 'query', generator: 'search', gsrsearch: query + ' filetype:bitmap|drawing', gsrnamespace: '6', gsrlimit: '10',
        prop: 'imageinfo', iiprop: 'url|mime|extmetadata', iiurlwidth: String(WIDTH)
    });
    const pages = Object.values((data.query && data.query.pages) || {}).sort((a, b) => a.index - b.index);
    const found = pages.map(p => {
        const info = (p.imageinfo || [])[0];
        if (!info) return null;
        const m = info.extmetadata || {};
        const license = strip(m.LicenseShortName && m.LicenseShortName.value);
        const terms = strip(m.UsageTerms && m.UsageTerms.value);
        return {
            title: p.title, mime: info.mime, thumb: info.thumburl || info.url, page: info.descriptionurl,
            license, terms, author: strip(m.Artist && m.Artist.value) || 'Unknown author',
            free: (FREE.test(license) || FREE.test(terms)) && !NOT_FREE.test(license + ' ' + terms)
        };
    }).filter(Boolean);
    cache[query] = found; fs.writeFileSync(cacheFile, JSON.stringify(cache));
    await sleep(250);
    return found;
}
async function download(url, file) {
    for (let attempt = 0; attempt < 4; attempt++) {
        const res = await fetch(url, { headers: { 'User-Agent': UA } });
        if (res.ok) { fs.writeFileSync(file, Buffer.from(await res.arrayBuffer())); return true; }
        await sleep(2000 * (attempt + 1));
    }
    return false;
}

(async () => {
    fs.mkdirSync(dir, { recursive: true });
    const dataFile = path.join(dir, 'pictures_data.js');
    const existing = (() => { try { return JSON.parse(fs.readFileSync(dataFile, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch (e) { return {}; } })();
    const out = Object.assign({}, existing);
    const labels = Object.keys(manifest).filter(l => !only || l === only);
    let total = 0, missing = [];
    for (const label of labels) {
        const entries = [], used = new Set();
        for (const { kind, query } of manifest[label]) {
            if (entries.length >= MAX) break;
            const hits = (await search(query)).filter(h => h.free && /^image\/(jpeg|png|svg\+xml|gif)$/.test(h.mime) && !BAD_TITLE.test(h.title) && !used.has(h.title));
            const hit = hits[0];
            if (!hit) { missing.push(`${label}: ${query}`); continue; }
            used.add(hit.title);
            const ext = /png|svg/.test(hit.mime) ? 'png' : 'jpg';
            const name = `${slug(label)}-${entries.length + 1}.${ext}`;
            if (!fs.existsSync(path.join(dir, name)) && !(await download(hit.thumb, path.join(dir, name)))) { missing.push(`${label}: download failed ${hit.title}`); continue; }
            entries.push({ src: 'pictures/' + name, kind, caption: query, title: hit.title.replace(/^File:/, ''), author: hit.author, license: hit.license || hit.terms, page: hit.page });
            total++;
        }
        if (entries.length) out[label] = entries; else delete out[label];
        process.stdout.write(`${entries.length ? 'ok  ' : 'none'} ${label} (${entries.length})\n`);
    }
    fs.writeFileSync(dataFile, '// Generated by tools/fetch_pictures.js: picture files and credits per ideology\nconst HV_PICTURES = ' + JSON.stringify(out, null, 1) + ';\n');
    const lines = ['# Picture credits', '', 'All pictures are files from Wikimedia Commons under free licences. Each links to its Commons page.', ''];
    Object.keys(out).sort().forEach(label => {
        lines.push(`## ${label}`);
        out[label].forEach(p => lines.push(`- ${p.src}: [${p.title}](${p.page}), ${p.author}, ${p.license}`));
        lines.push('');
    });
    fs.writeFileSync(path.join(dir, 'ATTRIBUTION.md'), lines.join('\n'));
    console.log(`\n${total} pictures for ${Object.keys(out).length} ideologies. ${missing.length} queries without a free match (see below).`);
    missing.forEach(m => console.log('  no free match: ' + m));
})().catch(e => { console.error(e); process.exit(1); });
