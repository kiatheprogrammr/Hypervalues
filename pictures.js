/* Shows the real pictures (figures, party emblems, flags) of an ideology, with their credits. Pictures come from
   pictures/pictures_data.js, written by tools/fetch_pictures.js. Without them nothing is shown. */
const HVPictures = (function () {
    const KIND = { f: 'Figure', p: 'Party or movement', n: 'Flag' };
    // the caption only names the picture: strip words such as "portrait", "emblem", "logo" and years; the credit stays in the link and its tooltip
    function cleanName(p) {
        let n = String(p.caption || p.title || '').replace(/^Flag of (the )?/i, '');
        n = n.replace(/\s+(portrait|emblem|logo|symbol|flag|photo)$/i, '').replace(/\s+(19|20)\d\d$/, '');
        return n.trim() || p.title;
    }
    function list(label) {
        return (typeof HV_PICTURES !== 'undefined' && HV_PICTURES[label]) || [];
    }
    function mount(container, label, options) {
        if (!container) return;
        container.innerHTML = '';
        const pics = list(label).slice(0, (options && options.max) || 3);
        if (!pics.length) { container.style.display = 'none'; return; }
        container.style.display = '';
        container.className = 'hv-pictures';
        pics.forEach(p => {
            const fig = document.createElement('figure');
            const img = document.createElement('img');
            img.src = p.src; img.alt = p.caption; img.loading = 'lazy'; img.decoding = 'async';
            img.onerror = () => { fig.style.display = 'none'; };
            const cap = document.createElement('figcaption');
            const link = document.createElement('a');
            link.href = p.page; link.target = '_blank'; link.rel = 'noopener'; link.textContent = cleanName(p);
            link.title = `${p.author}, ${p.license}`;
            cap.append((KIND[p.kind] || '') + ': ', link);
            fig.append(img, cap);
            container.appendChild(fig);
        });
    }
    return { list, mount };
})();
