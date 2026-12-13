// Fetches pictures for the entities HyperAxes had none for (tools/entity_media_missing.json), from Wikimedia only:
//   node tools/fetch_entity_media.js [type] [id ...]     then   node tools/build_entities.js ../Hyperaxes
// Page image from English Wikipedia, kept only if the file is on Commons with a free licence (public domain, CC, GFDL...).
// Writes media/{figures,flags,parties}/<id>.<ext> and adds its credit to media/credits.json. Resumable: finished ids are skipped.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), mediaDir = path.join(root, 'media'), creditsFile = path.join(mediaDir, 'credits.json');
const UA = 'HypervaluesMedia/1.0 (https://github.com/kiatheprogrammr/Hypervalues)';
const FREE = /public domain|^pd|cc0|cc[- ]by|creative commons|gfdl|free art|attribution|no restrictions|copyrighted free use/i;
const NONFREE = /fair use|non-free|nonfree|all rights reserved/i;
const dirOf = t => t === 'figure' ? 'figures' : t === 'nation' ? 'flags' : 'parties';
async function run(opts) {
    opts = opts || {};
    const f = opts.fetch || fetch, args = opts.args || process.argv.slice(2);
    const types = ['figure', 'party', 'nation', 'house', 'body'], type = types.includes(args[0]) ? args[0] : null, only = args.filter(a => !types.includes(a));
    const todo = JSON.parse(fs.readFileSync(path.join(root, 'tools/entity_media_missing.json'), 'utf8')).filter(e => (!type || e.type === type) && (!only.length || only.includes(e.id)));
    fs.mkdirSync(mediaDir, { recursive: true });
    const credits = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, 'utf8')) : {};
    const get = async url => { const r = await f(url, { headers: { 'User-Agent': UA } }); if (!r.ok) throw new Error(r.status + ' ' + url); return r; };
    const api = (host, q) => get(`https://${host}/w/api.php?format=json&origin=*&` + q).then(r => r.json());
    let done = 0, skipped = 0, none = 0;
    async function one(e) {
        if (credits[e.id] && fs.existsSync(path.join(mediaDir, credits[e.id].file.replace(/^media\//, '')))) { skipped++; return; }
        const title = e.type === 'nation' ? 'Flag of ' + e.name.replace(/^the /i, '') : (e.wiki || e.name).replace(/_/g, ' ');
        const j = await api('en.wikipedia.org', `action=query&redirects=1&prop=pageimages&piprop=name|thumbnail&pithumbsize=360&titles=${encodeURIComponent(title)}`);
        const page = Object.values((j.query && j.query.pages) || {})[0];
        if (!page || !page.pageimage || !page.thumbnail) { none++; return; }
        const k = await api('commons.wikimedia.org', `action=query&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent('File:' + page.pageimage)}`);
        const info = (Object.values((k.query && k.query.pages) || {})[0] || {}).imageinfo;
        const md = info && info[0] && info[0].extmetadata;
        const lic = md && md.LicenseShortName && md.LicenseShortName.value || '';
        if (!md || !lic || NONFREE.test(lic) || !FREE.test(lic)) { none++; return; }      // not on Commons or not free: keep the initials tile
        const ext = (/\.(svg|png|jpe?g|webp|gif)/i.exec(page.thumbnail.source) || ['', 'png'])[1].toLowerCase().replace('jpeg', 'jpg');
        const rel = `media/${dirOf(e.type)}/${e.id}.${ext}`;
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), Buffer.from(await (await get(page.thumbnail.source)).arrayBuffer()));
        const strip = s => String(s || '').replace(/<[^>]*>/g, '').trim();
        credits[e.id] = { file: rel, source: 'https://en.wikipedia.org/wiki/' + encodeURIComponent((page.title || title).replace(/ /g, '_')), commons: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(page.pageimage), license: strip(lic), author: strip(md.Artist && md.Artist.value) || 'Unknown' };
        fs.writeFileSync(creditsFile, JSON.stringify(credits)); done++;
    }
    const queue = todo.slice(); const worker = async () => { for (let e; (e = queue.shift());) { try { await one(e); } catch (err) { console.error('failed', e.id, err.message); } } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    console.log(`fetched ${done}, already there ${skipped}, no free picture ${none}, of ${todo.length}`);
    return { done, skipped, none };
}
module.exports = { run };
if (require.main === module) run();
