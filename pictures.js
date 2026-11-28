/* Shows the real pictures (figures, party emblems, flags) of an ideology, with their credits. Pictures come from
   pictures/pictures_data.js, written by tools/fetch_pictures.js. Without them nothing is shown. */
const HVPictures = (function () {
    const KIND = { f: 'Figure', p: 'Party or movement', n: 'Flag' };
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
            img.src = p.src; img.alt = p.caption; img.loading = 'lazy';
            img.onerror = () => { fig.style.display = 'none'; };
            const cap = document.createElement('figcaption');
            const link = document.createElement('a');
            link.href = p.page; link.target = '_blank'; link.rel = 'noopener'; link.textContent = p.title;
            cap.append((KIND[p.kind] || '') + ': ', link, `, ${p.author}, ${p.license}`);
            fig.append(img, cap);
            container.appendChild(fig);
        });
    }
    return { list, mount };
})();
