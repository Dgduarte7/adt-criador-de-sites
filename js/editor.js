/* =========================================================
   ADT — editor visual
   editor.html?modelo=<chave>  → novo site a partir de um modelo
   editor.html?id=<n>          → edita um site salvo na conta
   ========================================================= */
import { TEMPLATES, renderSite, esc } from './templates.js';

const $ = (s, el = document) => el.querySelector(s);
const params = new URLSearchParams(location.search);
const API = 'api/sites.php';

const state = {
    id: null,
    slug: null,
    published: false,
    template: params.get('modelo') in TEMPLATES ? params.get('modelo') : 'neon',
    title: '',
    data: {},
    user: null,
    dirty: false,
};

const clone = (o) => JSON.parse(JSON.stringify(o));
const draftKey = () => (state.id ? `adt:site:${state.id}` : `adt:draft:${state.template}`);
const siteUrl = () => new URL(`site.php?s=${state.slug}`, location.href).href;

/* ---------------- status / modal ---------------- */
let statusTimer;
function status(msg, err = false, keep = false) {
    const el = $('#status');
    el.textContent = msg;
    el.classList.toggle('err', err);
    clearTimeout(statusTimer);
    if (!keep) statusTimer = setTimeout(() => { el.textContent = state.dirty ? 'Alterações não salvas' : ''; }, 2600);
}

function modal(html) {
    $('#modalBody').innerHTML = html;
    $('#modal').hidden = false;
    $('#modal').querySelector('button, a, input')?.focus();
}
function closeModal() { $('#modal').hidden = true; }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

/* ---------------- prévia ---------------- */
const frame = $('#preview');
let previewScroll = 0;
let renderTimer;

window.addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow || !e.data) return;
    if (typeof e.data.adtScroll === 'number') previewScroll = e.data.adtScroll;
    if (e.data.adtReady && previewScroll) frame.contentWindow.postMessage({ adtScrollTo: previewScroll }, '*');
});

function renderPreview() {
    frame.srcdoc = renderSite(state.template, state.data);
}
function schedule() {
    state.dirty = true;
    $('#status').textContent = 'Alterações não salvas';
    $('#status').classList.remove('err');
    try { localStorage.setItem(draftKey(), JSON.stringify({ title: state.title, template: state.template, data: state.data })); } catch { /* cheio */ }
    clearTimeout(renderTimer);
    renderTimer = setTimeout(renderPreview, 280);
}

/* ---------------- formulário gerado pelo schema ---------------- */
const getPath = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), state.data);
function setPath(path, value) {
    const keys = path.split('.');
    let o = state.data;
    keys.slice(0, -1).forEach((k) => { o = o[k]; });
    o[keys.at(-1)] = value;
}

function fieldHtml(f, path) {
    const v = getPath(path) ?? '';
    const id = `f_${path.replace(/\./g, '_')}`;
    const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
    if (f.type === 'textarea') {
        return `<label class="f" for="${id}"><span>${esc(f.label)}</span><textarea id="${id}" data-path="${path}" rows="${f.rows || 3}">${esc(v)}</textarea>${hint}</label>`;
    }
    if (f.type === 'color') {
        return `<div class="f"><span>${esc(f.label)}</span><div class="color-row">
            <input type="color" data-path="${path}" value="${esc(v || '#6ac3cf')}" aria-label="${esc(f.label)}">
            <input type="text" data-path="${path}" data-hex value="${esc(v)}" maxlength="7" aria-label="${esc(f.label)} (hex)"></div></div>`;
    }
    const type = f.type === 'date' ? 'date' : 'text';
    return `<label class="f" for="${id}"><span>${esc(f.label)}</span><input id="${id}" type="${type}" data-path="${path}" value="${esc(v)}">${hint}</label>`;
}

function listHtml(f, path) {
    const items = getPath(path) || [];
    const rows = items.map((it, i) => `
        <details class="item" data-item="${path}.${i}">
          <summary><span class="n">${i + 1}</span><span class="t">${esc(it.title || `${f.itemLabel} ${i + 1}`)}</span>
            <span class="item-tools">
              <button type="button" data-move="${path}|${i}|-1" title="Subir" ${i === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
              <button type="button" data-move="${path}|${i}|1" title="Descer" ${i === items.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
              <button type="button" class="del" data-del="${path}|${i}" title="Remover"><i class="fa-regular fa-trash-can"></i></button>
            </span></summary>
          <div class="item-body">${f.fields.map((sf) => fieldHtml(sf, `${path}.${i}.${sf.key}`)).join('')}</div>
        </details>`).join('');
    return `<div class="lst" data-list="${path}">
        <div class="lst-label"><span>${esc(f.label)} (${items.length})</span></div>
        ${rows}
        <button type="button" class="add-btn" data-add="${path}"><i class="fa-solid fa-plus"></i> Adicionar ${esc(f.itemLabel.toLowerCase())}</button>
      </div>`;
}

function buildForm(openState) {
    const t = TEMPLATES[state.template];
    const form = $('#form');
    const open = openState || { groups: new Set([0]), items: new Set() };
    form.innerHTML = t.schema.map((g, gi) => `
        <details class="grp" data-g="${gi}" ${open.groups.has(gi) ? 'open' : ''}>
          <summary><span class="gi"><i class="fa-solid ${g.icon}"></i></span>${esc(g.group)}</summary>
          <div class="grp-body">${g.fields.map((f) => (f.type === 'list' ? listHtml(f, f.key) : fieldHtml(f, f.key))).join('')}</div>
        </details>`).join('');
    open.items.forEach((p) => { const el = form.querySelector(`[data-item="${p}"]`); if (el) el.open = true; });
}

function currentOpenState() {
    return {
        groups: new Set([...document.querySelectorAll('.grp[open]')].map((g) => +g.dataset.g)),
        items: new Set([...document.querySelectorAll('.item[open]')].map((i) => i.dataset.item)),
    };
}

function findListField(path) {
    for (const g of TEMPLATES[state.template].schema) {
        const f = g.fields.find((x) => x.key === path && x.type === 'list');
        if (f) return f;
    }
    return null;
}

$('#form').addEventListener('input', (e) => {
    const el = e.target;
    const path = el.dataset.path;
    if (!path) return;
    let v = el.value;
    if (el.dataset.hex !== undefined) {
        if (!/^#[0-9a-f]{6}$/i.test(v)) return; // espera o hex completo
        el.parentElement.querySelector('input[type="color"]').value = v;
    } else if (el.type === 'color') {
        el.parentElement.querySelector('[data-hex]').value = v;
    }
    setPath(path, v);
    // atualiza o título do item da lista ao vivo
    if (path.endsWith('.title')) {
        const item = el.closest('.item');
        if (item) item.querySelector('.t').textContent = v || '…';
    }
    schedule();
});

$('#form').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const open = currentOpenState();
    if (btn.dataset.add) {
        const path = btn.dataset.add;
        const f = findListField(path);
        const arr = getPath(path) || [];
        const blank = Object.fromEntries(f.fields.map((sf) => [sf.key, '']));
        blank.title = `${f.itemLabel} ${arr.length + 1}`;
        arr.push(blank);
        setPath(path, arr);
        open.items.add(`${path}.${arr.length - 1}`);
    } else if (btn.dataset.del) {
        e.preventDefault();
        const [path, i] = btn.dataset.del.split('|');
        const arr = getPath(path);
        if (!confirm(`Remover "${arr[+i].title || 'item'}"?`)) return;
        arr.splice(+i, 1);
        open.items.clear();
    } else if (btn.dataset.move) {
        e.preventDefault();
        const [path, i, dir] = btn.dataset.move.split('|');
        const arr = getPath(path);
        const j = +i + +dir;
        if (j < 0 || j >= arr.length) return;
        [arr[i], arr[j]] = [arr[j], arr[i]];
        open.items.clear();
        open.items.add(`${path}.${j}`);
    } else {
        return;
    }
    buildForm(open);
    schedule();
});

/* ---------------- título / dispositivos / painel ---------------- */
$('#siteTitle').addEventListener('input', (e) => { state.title = e.target.value; schedule(); });

document.querySelectorAll('[data-device]').forEach((b) => {
    if (b.tagName !== 'BUTTON') return;
    b.addEventListener('click', () => {
        document.querySelectorAll('.devices button').forEach((x) => x.classList.toggle('on', x === b));
        $('#frameWrap').dataset.device = b.dataset.device;
    });
});

$('#btnPanel').addEventListener('click', () => document.body.classList.toggle('panel-open'));

$('#btnReset').addEventListener('click', () => {
    if (!confirm('Substituir todo o conteúdo pelo exemplo do modelo? Isso não pode ser desfeito.')) return;
    state.data = clone(TEMPLATES[state.template].defaults);
    buildForm();
    schedule();
});

/* ---------------- baixar HTML ---------------- */
$('#btnDownload').addEventListener('click', () => {
    const html = renderSite(state.template, state.data);
    const name = (state.title || 'meu-site').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'site';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    a.download = `${name}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    status('HTML baixado ✓');
});

/* ---------------- API ---------------- */
async function api(body) {
    const r = await fetch(API, {
        method: body ? 'POST' : 'GET',
        headers: body ? { 'Content-Type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined,
        credentials: 'same-origin',
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(json.error || r.status), { status: r.status, code: json.error });
    return json;
}

function askLogin(action) {
    modal(`<div class="big-ico"><i class="fa-solid fa-user-lock"></i></div>
        <h3 id="modalTitle">Entre para ${action}</h3>
        <p>Seu trabalho está guardado neste navegador. Depois de entrar, volte para este modelo e ele estará do jeito que você deixou.</p>
        <p style="margin-top:10px">Enquanto isso, você já pode <strong>baixar o HTML</strong> do site.</p>
        <div class="actions"><a class="btn btn-ghost" href="login.html">Entrar</a><a class="btn btn-primary" href="register.html">Criar conta grátis</a></div>`);
}

async function save({ quiet = false } = {}) {
    if (!state.user) { askLogin('salvar'); return false; }
    const btn = $('#btnSave');
    btn.disabled = true;
    status('Salvando…', false, true);
    try {
        const wasNew = !state.id;
        const res = await api({ action: 'save', id: state.id, template: state.template, title: state.title || 'Meu site', data: state.data });
        if (wasNew) {
            try { localStorage.removeItem(draftKey()); } catch { /* */ }
            state.id = res.id;
            history.replaceState(null, '', `editor.html?id=${res.id}`);
        }
        state.slug = res.slug;
        state.published = res.published;
        state.dirty = false;
        try { localStorage.removeItem(draftKey()); } catch { /* */ }
        updateUrlBar();
        if (!quiet) status('Salvo ✓');
        return true;
    } catch (err) {
        if (err.status === 401) { state.user = null; askLogin('salvar'); }
        else status(err.code === 'grande' ? 'Conteúdo grande demais' : 'Erro ao salvar. Tente de novo.', true);
        return false;
    } finally {
        btn.disabled = false;
    }
}

$('#btnSave').addEventListener('click', () => save());
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
});

function publishModal() {
    const link = siteUrl();
    modal(`<div class="big-ico"><i class="fa-solid fa-rocket"></i></div>
        <h3 id="modalTitle">${state.published ? 'Seu site está no ar!' : 'Publicar site'}</h3>
        <p>${state.published ? 'Qualquer pessoa com o link pode ver o site. As próximas alterações aparecem assim que você salvar.' : 'Ative a publicação para liberar o link para qualquer pessoa.'}</p>
        <div class="switch-row"><span>Site público</span><button class="toggle ${state.published ? 'on' : ''}" id="pubToggle" role="switch" aria-checked="${state.published}" aria-label="Site público"></button></div>
        <div class="copy-row"><input id="pubLink" readonly value="${esc(link)}"><button class="btn btn-ghost btn-sm" id="copyLink"><i class="fa-regular fa-copy"></i></button></div>
        <div class="actions"><a class="btn btn-primary" href="${esc(link)}" target="_blank" rel="noopener">Abrir site <i class="fa-solid fa-arrow-up-right-from-square"></i></a></div>`);
    $('#copyLink').onclick = async () => {
        try { await navigator.clipboard.writeText(link); } catch { $('#pubLink').select(); document.execCommand('copy'); }
        $('#copyLink').innerHTML = '<i class="fa-solid fa-check"></i>';
    };
    $('#pubToggle').onclick = async () => {
        try {
            const res = await api({ action: 'publish', id: state.id, published: !state.published });
            state.published = res.published;
            publishModal();
            status(state.published ? 'Publicado ✓' : 'Site despublicado');
        } catch { status('Erro ao publicar', true); }
    };
}

$('#btnPublish').addEventListener('click', async () => {
    if (!state.user) { askLogin('publicar'); return; }
    if ((state.dirty || !state.id) && !(await save({ quiet: true }))) return;
    if (!state.published) {
        try {
            const res = await api({ action: 'publish', id: state.id, published: true });
            state.published = res.published;
        } catch { status('Erro ao publicar', true); return; }
    }
    publishModal();
});

window.addEventListener('beforeunload', (e) => {
    if (state.dirty && state.user) { e.preventDefault(); e.returnValue = ''; }
});

function updateUrlBar() {
    $('#frameUrl').textContent = state.slug ? siteUrl().replace(/^https?:\/\//, '') : `${state.title || 'meu-site'} — prévia`;
}

/* ---------------- inicialização ---------------- */
async function init() {
    // usuário logado?
    try {
        const r = await fetch('session.php', { credentials: 'same-origin' });
        state.user = r.ok ? (await r.json()).user : null;
    } catch { state.user = null; }

    const id = Number(params.get('id'));
    if (id && state.user) {
        try {
            const r = await fetch(`${API}?id=${id}`, { credentials: 'same-origin' });
            if (!r.ok) throw new Error(r.status);
            const site = await r.json();
            Object.assign(state, { id: site.id, slug: site.slug, published: site.published, template: site.template, title: site.title });
            state.data = { ...clone(TEMPLATES[site.template].defaults), ...site.data };
        } catch {
            status('Site não encontrado', true, true);
        }
    } else if (id && !state.user) {
        askLogin('editar este site');
    }

    if (!state.id) {
        let draft = null;
        try { draft = JSON.parse(localStorage.getItem(draftKey())); } catch { /* */ }
        const t = TEMPLATES[state.template];
        state.data = { ...clone(t.defaults), ...(draft?.data || {}) };
        state.title = draft?.title || t.defaults.brand;
        if (draft) status('Rascunho restaurado');
    }

    const t = TEMPLATES[state.template];
    $('#siteTitle').value = state.title;
    $('#tplName').textContent = `Modelo: ${t.name}`;
    document.title = `${state.title} — Editor ADT`;
    buildForm();
    renderPreview();
    updateUrlBar();
    if (!state.user) status('Modo visitante: entre para salvar', false, true);
}

init();
