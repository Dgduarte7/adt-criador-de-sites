/* ADT — galeria de modelos: filtro, seleção, "Meus sites" e usuário logado */
(() => {
    const cards = [...document.querySelectorAll('.tpl')];
    const bar = document.getElementById('actionBar');
    const chosen = document.getElementById('chosenName');
    const useBtn = document.getElementById('useTemplate');
    const demoBtn = document.getElementById('demoTemplate');
    const NAMES = Object.fromEntries(cards.map((c) => [c.dataset.key, c.dataset.name]));

    // filtros
    document.querySelectorAll('.filter').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter').forEach((b) => b.classList.toggle('active', b === btn));
            const f = btn.dataset.filter;
            cards.forEach((c) => c.classList.toggle('hidden', f !== 'todos' && c.dataset.cat !== f));
        });
    });

    // seleção de modelo → barra com "Ver demo" e "Usar este modelo"
    const select = (card) => {
        cards.forEach((c) => c.classList.toggle('selected', c === card));
        chosen.textContent = card.dataset.name;
        useBtn.href = `editor.html?modelo=${card.dataset.key}`;
        demoBtn.href = `demo.html?modelo=${card.dataset.key}`;
        bar.classList.add('show');
        try { localStorage.setItem('adt:modelo', card.dataset.key); } catch { /* */ }
    };
    cards.forEach((card) => {
        card.addEventListener('click', () => select(card));
        card.addEventListener('dblclick', () => { location.href = `editor.html?modelo=${card.dataset.key}`; });
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(card); }
        });
    });

    let saved = null;
    try { saved = localStorage.getItem('adt:modelo'); } catch { /* */ }
    const savedCard = cards.find((c) => c.dataset.key === saved);
    if (savedCard) select(savedCard);

    // "Meus sites"
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmtDate = (s) => new Date(s.replace(' ', 'T')).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

    async function loadSites() {
        const r = await fetch('api/sites.php', { credentials: 'same-origin' });
        if (!r.ok) return;
        const { sites } = await r.json();
        const box = document.getElementById('mySites');
        const listEl = document.getElementById('mySitesList');
        box.hidden = !sites.length;
        document.getElementById('mySitesCount').textContent = `${sites.length} ${sites.length === 1 ? 'site' : 'sites'}`;
        listEl.innerHTML = sites.map((s) => `
            <div class="site-row" data-id="${s.id}">
              <div class="info">
                <h3>${esc(s.title)}</h3>
                <p><span class="pub-dot ${s.published ? 'on' : ''}"></span>${s.published ? 'Publicado' : 'Rascunho'} · ${esc(NAMES[s.template] || s.template)} · ${esc(fmtDate(s.updated_at))}</p>
              </div>
              <div class="tools">
                <a href="site.php?s=${encodeURIComponent(s.slug)}" target="_blank" rel="noopener" title="Abrir site"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
                <a href="editor.html?id=${s.id}" title="Editar"><i class="fa-solid fa-pen"></i></a>
                <button class="del" data-del="${s.id}" title="Excluir"><i class="fa-regular fa-trash-can"></i></button>
              </div>
            </div>`).join('');
    }

    document.getElementById('mySitesList').addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-del]');
        if (!btn) return;
        const title = btn.closest('.site-row').querySelector('h3').textContent;
        if (!confirm(`Excluir o site "${title}"? Essa ação não pode ser desfeita.`)) return;
        await fetch('api/sites.php', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'delete', id: Number(btn.dataset.del) }),
        });
        loadSites();
    });

    // usuário logado (só funciona servido pelo Apache/PHP)
    fetch('session.php', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
            if (!data || !data.user) return;
            const actions = document.getElementById('navActions');
            actions.innerHTML = '';
            const chip = document.createElement('span');
            chip.className = 'user-chip';
            chip.innerHTML = '<i class="fa-regular fa-circle-user"></i> Olá, <strong></strong>';
            chip.querySelector('strong').textContent = data.user;
            const out = document.createElement('a');
            out.href = 'logout.php';
            out.className = 'btn btn-ghost btn-sm';
            out.innerHTML = 'Sair <i class="fa-solid fa-arrow-right-from-bracket"></i>';
            actions.append(chip, out);
            loadSites();
        })
        .catch(() => {});
})();
