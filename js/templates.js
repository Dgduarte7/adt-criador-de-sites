/* =========================================================
   ADT — motor dos modelos de site
   Cada modelo declara: nome, campos editáveis (schema), dados padrão
   e uma função render(dados) que devolve um HTML completo e independente.
   Usado pelo editor (prévia), pelo site.php (site publicado) e pelo download.
   ========================================================= */

/* ---------- utilitários de segurança/formatação ---------- */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const txt = (s) => esc(s).replace(/\n/g, '<br>');
const paras = (s) => String(s ?? '').split(/\n{2,}/).map((p) => `<p>${txt(p.trim())}</p>`).join('');
const url = (u) => {
    u = String(u ?? '').trim();
    if (!u) return '';
    if (/^(https?:|mailto:|tel:|#)/i.test(u)) return esc(u);
    if (/^[\w-]+(\.[\w-]+)+/i.test(u)) return esc('https://' + u);
    return '';
};
const hex = (c, fb) => (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(String(c ?? '')) ? c : fb);
const digits = (s) => String(s ?? '').replace(/\D/g, '');
const num = (v) => Number(String(v ?? '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) || 0;
const money = (v) => num(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const list = (a) => (Array.isArray(a) ? a : []);
const insta = (h) => {
    h = String(h ?? '').trim();
    if (!h) return '';
    return /^https?:/i.test(h) ? url(h) : esc('https://instagram.com/' + h.replace(/^@/, ''));
};
const mapsLink = (addr) => esc('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr || ''));

/* ---------- campos comuns a todos os modelos ---------- */
const COMMON = [
    {
        group: 'Identidade', icon: 'fa-palette', fields: [
            { key: 'brand', label: 'Nome do site / marca', type: 'text' },
            { key: 'accent', label: 'Cor principal', type: 'color' },
            { key: 'accent2', label: 'Cor secundária', type: 'color' },
        ],
    },
    {
        group: 'Contato', icon: 'fa-address-book', fields: [
            { key: 'whatsapp', label: 'WhatsApp (com DDI e DDD)', type: 'text', hint: 'Ex.: 5551999998888. Pedidos e formulários chegam aqui.' },
            { key: 'email', label: 'E-mail', type: 'text' },
            { key: 'instagram', label: 'Instagram', type: 'text', hint: '@seuperfil ou link' },
            { key: 'address', label: 'Endereço', type: 'text' },
        ],
    },
];

/* ---------- base compartilhada (CSS + JS dos sites gerados) ---------- */
const BASE_CSS = `
*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:80px}
body{font-family:var(--font);background:var(--bg);color:var(--fg);line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{max-width:100%;display:block}a{color:inherit;text-decoration:none}
button,input,textarea,select{font:inherit;color:inherit}
.wrap{width:100%;max-width:1140px;margin:0 auto;padding:0 22px}
section{padding:96px 0}
.nav{position:sticky;top:0;z-index:30;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);background:var(--navbg);border-bottom:1px solid var(--line)}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;height:68px;gap:20px}
.logo{font-weight:700;font-size:20px;letter-spacing:-.02em}
.nav-links{display:flex;gap:26px;list-style:none;font-size:15px;align-items:center}
.nav-links a{opacity:.75;transition:opacity .2s}.nav-links a:hover{opacity:1}
.menu-btn{display:none;width:42px;height:42px;border-radius:10px;border:1px solid var(--line);background:none;cursor:pointer;font-size:18px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:50px;padding:0 26px;border-radius:var(--r-btn,999px);border:0;cursor:pointer;font-weight:600;background:var(--a);color:var(--on-a,#fff);transition:transform .25s,box-shadow .25s,opacity .25s}
.btn:hover{transform:translateY(-2px);box-shadow:0 12px 30px -10px var(--a)}
.btn.ghost{background:transparent;color:var(--fg);border:1px solid var(--line)}
.btn.ghost:hover{box-shadow:none;border-color:var(--fg)}
.h-sec{font-size:clamp(28px,4vw,44px);line-height:1.1;letter-spacing:-.02em;margin-bottom:14px}
.sub{opacity:.7;max-width:620px}
.field{display:grid;gap:6px;font-size:14px}
.field input,.field textarea,.field select{width:100%;padding:13px 15px;border-radius:12px;border:1px solid var(--line);background:var(--inbg,transparent);outline:none;transition:border-color .2s}
.field input:focus,.field textarea:focus,.field select:focus{border-color:var(--a)}
.ok{padding:12px 14px;border-radius:12px;background:color-mix(in srgb,var(--a) 15%,transparent);font-size:14px}
.rv{opacity:0;transform:translateY(28px);transition:opacity .8s cubic-bezier(.22,1,.36,1),transform .8s cubic-bezier(.22,1,.36,1)}
.rv.in{opacity:1;transform:none}
.foot{padding:40px 0;border-top:1px solid var(--line);font-size:14px;opacity:.8}
.foot .wrap{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
.foot a{text-decoration:underline;text-underline-offset:3px}
.wa-float{position:fixed;right:20px;bottom:20px;z-index:40;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#25d366;color:#fff;box-shadow:0 10px 30px -6px rgba(0,0,0,.4);transition:transform .25s}
.wa-float:hover{transform:scale(1.08)}
.wa-float svg{width:30px;height:30px;fill:#fff}
@media(max-width:820px){
  .menu-btn{display:grid;place-items:center}
  .nav-links{position:absolute;top:68px;left:0;right:0;flex-direction:column;align-items:stretch;gap:0;padding:10px 22px 18px;background:var(--bg);border-bottom:1px solid var(--line);display:none}
  .nav-links a{display:block;padding:12px 0}
  .menu-open .nav-links{display:flex}
  section{padding:72px 0}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.rv{opacity:1;transform:none}}
`;

const BASE_JS = `
(function(){
  var inFrame = window.parent !== window;
  var b = document.body;
  var mb = document.querySelector('.menu-btn');
  if (mb) mb.addEventListener('click', function(){ b.classList.toggle('menu-open'); });
  document.querySelectorAll('.nav-links a').forEach(function(a){ a.addEventListener('click', function(){ b.classList.remove('menu-open'); }); });
  var rv = document.querySelectorAll('.rv');
  if (inFrame || !('IntersectionObserver' in window)) { rv.forEach(function(e){ e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .1 });
    rv.forEach(function(e){ io.observe(e); });
  }
  // prévia do editor: mantém a posição de rolagem entre atualizações
  if (inFrame) {
    addEventListener('scroll', function(){ parent.postMessage({ adtScroll: scrollY }, '*'); }, { passive: true });
    addEventListener('message', function(e){ if (e.data && typeof e.data.adtScrollTo === 'number') { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, e.data.adtScrollTo); } });
    parent.postMessage({ adtReady: true }, '*');
  }
  // envio de formulários: WhatsApp (se houver) ou e-mail
  window.adtSend = function(title, text){
    var wa = b.dataset.wa, mail = b.dataset.mail, msg = title + '\\n\\n' + text;
    if (wa) window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(msg), '_blank');
    else if (mail) location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text);
    else alert('Configure um WhatsApp ou e-mail no editor para receber mensagens.');
  };
  document.querySelectorAll('form[data-send]').forEach(function(f){
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var lines = [];
      new FormData(f).forEach(function(v, k){ if (String(v).trim()) lines.push(k + ': ' + v); });
      adtSend(f.dataset.send, lines.join('\\n'));
      var ok = f.querySelector('.ok'); if (ok) ok.hidden = false;
      f.reset();
    });
  });
  window.adtStore = {
    get: function(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } },
    set: function(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  };
})();
`;

const WA_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.8-3.8-1.8-5.9C5 9.9 9.9 5.2 16 5.2s11 4.7 11 10.6-4.9 10.6-11 10.6zm6-7.9c-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.8.2-.2.3-.9 1.1-1 1.3-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.7-1.6-1-.9-1.7-2-1.9-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.5c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.4 1.4.6 1.9.7.8.3 1.5.2 2.1.1.6-.1 2-.8 2.2-1.6.3-.8.3-1.4.2-1.6-.1-.1-.3-.2-.6-.4z"/></svg>';

function page(d, { title, font, fontCss, vars, css, body, js = '' }) {
    const wa = digits(d.whatsapp);
    const mail = String(d.email ?? '').trim();
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(d.subtitle || d.headline || '')}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${font}&display=swap" rel="stylesheet">
<style>:root{--font:${fontCss};--a:${hex(d.accent, '#6ac3cf')};--b:${hex(d.accent2, '#8b5cf6')};${vars}}${BASE_CSS}${css}</style>
</head>
<body data-wa="${esc(wa)}" data-mail="${esc(mail)}">
${body}
${wa ? `<a class="wa-float" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp">${WA_ICON}</a>` : ''}
<script>${BASE_JS}${js}</script>
</body>
</html>`;
}

const navBar = (d, links, extra = '') => `
<nav class="nav"><div class="wrap">
  <a href="#top" class="logo">${esc(d.brand)}</a>
  <ul class="nav-links">${links.map(([h, l]) => `<li><a href="#${h}">${esc(l)}</a></li>`).join('')}${extra}</ul>
  <button class="menu-btn" aria-label="Menu">☰</button>
</div></nav>`;

const footer = (d) => {
    const parts = [];
    if (d.email) parts.push(`<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`);
    if (d.instagram) parts.push(`<a href="${insta(d.instagram)}" target="_blank" rel="noopener">Instagram</a>`);
    if (d.address) parts.push(`<a href="${mapsLink(d.address)}" target="_blank" rel="noopener">${esc(d.address)}</a>`);
    return `<footer class="foot"><div class="wrap"><span>© ${new Date().getFullYear()} ${esc(d.brand)}</span><span style="display:flex;gap:18px;flex-wrap:wrap">${parts.join('')}</span></div></footer>`;
};

/* =========================================================
   1) PORTFÓLIO NEON
   ========================================================= */
const neon = {
    name: 'Portfólio Neon', cat: 'criativo', tag: 'Criativo', desc: 'Para designers e devs',
    schema: [
        {
            group: 'Topo', icon: 'fa-star', fields: [
                { key: 'role', label: 'Profissão / chamada', type: 'text' },
                { key: 'headline', label: 'Título principal', type: 'textarea' },
                { key: 'subtitle', label: 'Subtítulo', type: 'textarea' },
                { key: 'ctaText', label: 'Texto do botão', type: 'text' },
            ],
        },
        {
            group: 'Projetos', icon: 'fa-briefcase', fields: [
                { key: 'projectsTitle', label: 'Título da seção', type: 'text' },
                {
                    key: 'projects', label: 'Projetos', type: 'list', itemLabel: 'Projeto', fields: [
                        { key: 'title', label: 'Nome', type: 'text' },
                        { key: 'tag', label: 'Categoria', type: 'text' },
                        { key: 'text', label: 'Descrição', type: 'textarea' },
                        { key: 'image', label: 'Imagem (link, opcional)', type: 'text' },
                        { key: 'link', label: 'Link do projeto (opcional)', type: 'text' },
                    ],
                },
            ],
        },
        {
            group: 'Sobre', icon: 'fa-user', fields: [
                { key: 'aboutTitle', label: 'Título', type: 'text' },
                { key: 'aboutText', label: 'Texto', type: 'textarea' },
                { key: 'skills', label: 'Habilidades (separe por vírgula)', type: 'text' },
            ],
        },
        ...COMMON,
    ],
    defaults: {
        brand: 'Ana Lima', accent: '#8ef0ff', accent2: '#d38cff',
        role: 'Designer de produto & desenvolvedora front-end',
        headline: 'Crio interfaces que as pessoas adoram usar.',
        subtitle: 'Há 6 anos transformando ideias em produtos digitais bonitos, rápidos e acessíveis.',
        ctaText: 'Ver projetos',
        projectsTitle: 'Projetos selecionados',
        projects: [
            { title: 'App Finança+', tag: 'Mobile', text: 'Aplicativo de controle financeiro com foco em simplicidade. +50 mil downloads.', image: '', link: '' },
            { title: 'Portal Educa', tag: 'Web', text: 'Plataforma de cursos online com player próprio e trilhas personalizadas.', image: '', link: '' },
            { title: 'Marca Café Sul', tag: 'Branding', text: 'Identidade visual completa para uma rede de cafeterias de Porto Alegre.', image: '', link: '' },
            { title: 'Dashboard Logis', tag: 'SaaS', text: 'Painel de logística em tempo real usado por mais de 200 empresas.', image: '', link: '' },
        ],
        aboutTitle: 'Sobre mim',
        aboutText: 'Sou apaixonada por design de interfaces e pela ponte entre design e código.\n\nJá trabalhei com startups, agências e grandes empresas, sempre buscando o equilíbrio entre estética e resultado.',
        skills: 'Figma, UI/UX, HTML & CSS, JavaScript, React, Design Systems',
        whatsapp: '', email: 'contato@analima.com', instagram: '@analima.design', address: '',
    },
    render(d) {
        const projects = list(d.projects).map((p, i) => {
            const img = url(p.image);
            const link = url(p.link);
            const tagOpen = link ? `<a class="proj rv" href="${link}" target="_blank" rel="noopener"` : '<article class="proj rv"';
            const tagClose = link ? '</a>' : '</article>';
            return `${tagOpen} style="transition-delay:${(i % 2) * 0.08}s">
              <div class="thumb" style="--h:${i * 47}deg">${img ? `<img src="${img}" alt="${esc(p.title)}" loading="lazy">` : `<span>${esc((p.title || '?').slice(0, 2))}</span>`}</div>
              <div class="proj-info"><div><h3>${esc(p.title)}</h3><p>${txt(p.text)}</p></div><span class="chip">${esc(p.tag)}</span></div>
            ${tagClose}`;
        }).join('');
        const skills = String(d.skills ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => `<li>${esc(s)}</li>`).join('');
        return page(d, {
            title: `${d.brand} — ${d.role}`,
            font: 'Space+Grotesk:wght@400;500;700',
            fontCss: '"Space Grotesk",system-ui,sans-serif',
            vars: '--bg:#07070d;--fg:#f1f2f8;--line:rgba(255,255,255,.1);--navbg:rgba(7,7,13,.7);--on-a:#07070d;--inbg:rgba(255,255,255,.04)',
            css: `
.hero{min-height:88vh;display:grid;place-items:center;text-align:center;position:relative;overflow:hidden}
.blob{position:absolute;width:min(70vw,620px);aspect-ratio:1;border-radius:50%;background:conic-gradient(from 0deg,var(--a),var(--b),var(--a));filter:blur(90px);opacity:.35;animation:spin 14s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.hero .wrap{position:relative}
.role{display:inline-block;padding:6px 16px;border:1px solid var(--line);border-radius:999px;font-size:14px;opacity:.85;margin-bottom:22px}
.hero h1{font-size:clamp(40px,7vw,88px);line-height:1;letter-spacing:-.04em;max-width:900px;margin:0 auto;background:linear-gradient(120deg,#fff 30%,var(--a),var(--b));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{margin:24px auto 34px;max-width:560px;opacity:.7;font-size:18px}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:24px;margin-top:44px}
.proj{display:block;border:1px solid var(--line);border-radius:22px;overflow:hidden;background:rgba(255,255,255,.03);transition:transform .4s,border-color .4s}
.proj:hover{transform:translateY(-6px);border-color:var(--a)}
.thumb{aspect-ratio:16/10;display:grid;place-items:center;background:linear-gradient(135deg,var(--a),var(--b));filter:hue-rotate(var(--h));position:relative;overflow:hidden}
.thumb span{font-size:64px;font-weight:700;color:rgba(0,0,0,.35);text-transform:uppercase}
.thumb img{width:100%;height:100%;object-fit:cover;filter:hue-rotate(calc(var(--h) * -1))}
.proj-info{display:flex;justify-content:space-between;gap:14px;padding:20px 22px 24px}
.proj-info h3{font-size:20px}.proj-info p{opacity:.65;font-size:15px;margin-top:4px}
.chip{align-self:flex-start;flex-shrink:0;font-size:12px;padding:4px 12px;border-radius:999px;border:1px solid var(--a);color:var(--a)}
.about{display:grid;grid-template-columns:1fr 1.2fr;gap:60px;align-items:start}
.about .txt p+p{margin-top:14px}.about .txt{opacity:.8;font-size:17px}
.skills{display:flex;flex-wrap:wrap;gap:10px;list-style:none;margin-top:26px}
.skills li{padding:8px 16px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid var(--line);font-size:14px}
.contact{max-width:640px;margin:0 auto;text-align:center}
.contact form{display:grid;gap:14px;margin-top:34px;text-align:left}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:820px){.grid,.about,.row2{grid-template-columns:1fr}.about{gap:24px}}`,
            body: `
${navBar(d, [['projetos', 'Projetos'], ['sobre', 'Sobre'], ['contato', 'Contato']])}
<header class="hero" id="top"><div class="blob"></div><div class="wrap">
  <span class="role rv">${esc(d.role)}</span>
  <h1 class="rv">${txt(d.headline)}</h1>
  <p class="rv">${txt(d.subtitle)}</p>
  <a href="#projetos" class="btn rv">${esc(d.ctaText || 'Ver projetos')} →</a>
</div></header>
<section id="projetos"><div class="wrap">
  <h2 class="h-sec rv">${esc(d.projectsTitle)}</h2>
  <div class="grid">${projects}</div>
</div></section>
<section id="sobre"><div class="wrap about">
  <h2 class="h-sec rv">${esc(d.aboutTitle)}</h2>
  <div class="rv"><div class="txt">${paras(d.aboutText)}</div><ul class="skills">${skills}</ul></div>
</div></section>
<section id="contato"><div class="wrap contact">
  <h2 class="h-sec rv">Vamos trabalhar juntos?</h2>
  <p class="sub rv" style="margin:0 auto">Conte um pouco sobre o seu projeto. Respondo em até 24h.</p>
  <form data-send="Novo contato pelo portfólio" class="rv">
    <div class="row2"><label class="field">Nome<input name="Nome" required></label><label class="field">E-mail<input name="E-mail" type="email" required></label></div>
    <label class="field">Mensagem<textarea name="Mensagem" rows="5" required></textarea></label>
    <button class="btn" type="submit">Enviar mensagem</button>
    <p class="ok" hidden>Mensagem pronta! Finalize o envio na janela que abriu.</p>
  </form>
</div></section>
${footer(d)}`,
        });
    },
};

/* =========================================================
   2) LOJA AURORA — com carrinho e pedido via WhatsApp
   ========================================================= */
const aurora = {
    name: 'Loja Aurora', cat: 'loja', tag: 'Loja', desc: 'E-commerce leve e elegante',
    schema: [
        {
            group: 'Topo', icon: 'fa-star', fields: [
                { key: 'badge', label: 'Selo (ex.: frete grátis)', type: 'text' },
                { key: 'headline', label: 'Título principal', type: 'textarea' },
                { key: 'subtitle', label: 'Subtítulo', type: 'textarea' },
                { key: 'ctaText', label: 'Texto do botão', type: 'text' },
            ],
        },
        {
            group: 'Produtos', icon: 'fa-bag-shopping', fields: [
                { key: 'productsTitle', label: 'Título da seção', type: 'text' },
                {
                    key: 'products', label: 'Produtos', type: 'list', itemLabel: 'Produto', fields: [
                        { key: 'title', label: 'Nome', type: 'text' },
                        { key: 'price', label: 'Preço (R$)', type: 'text' },
                        { key: 'emoji', label: 'Emoji (se não tiver imagem)', type: 'text' },
                        { key: 'image', label: 'Imagem (link, opcional)', type: 'text' },
                        { key: 'text', label: 'Descrição curta', type: 'textarea' },
                    ],
                },
            ],
        },
        {
            group: 'Sobre a loja', icon: 'fa-store', fields: [
                { key: 'aboutTitle', label: 'Título', type: 'text' },
                { key: 'aboutText', label: 'Texto', type: 'textarea' },
                { key: 'shipping', label: 'Informações de entrega', type: 'textarea' },
            ],
        },
        ...COMMON,
    ],
    defaults: {
        brand: 'Aurora', accent: '#e86a7a', accent2: '#f7b267',
        badge: 'Frete grátis acima de R$ 199',
        headline: 'Beleza natural, feita à mão.',
        subtitle: 'Cosméticos veganos e artesanais, produzidos em pequenos lotes com ingredientes brasileiros.',
        ctaText: 'Comprar agora',
        productsTitle: 'Mais vendidos',
        products: [
            { title: 'Sabonete de Argila Rosa', price: '29,90', emoji: '🌸', image: '', text: 'Limpeza suave para todos os tipos de pele.' },
            { title: 'Óleo Facial Aurora', price: '89,90', emoji: '✨', image: '', text: 'Blend de óleos vegetais com vitamina E.' },
            { title: 'Hidratante de Maracujá', price: '54,90', emoji: '🍋', image: '', text: 'Textura leve, absorção rápida.' },
            { title: 'Vela Aromática Lavanda', price: '64,90', emoji: '🕯️', image: '', text: 'Cera de soja e óleo essencial puro.' },
            { title: 'Kit Presente', price: '159,90', emoji: '🎁', image: '', text: 'Sabonete, óleo e vela numa caixa linda.' },
            { title: 'Sais de Banho', price: '39,90', emoji: '🛁', image: '', text: 'Sal marinho com pétalas e alecrim.' },
        ],
        aboutTitle: 'Feito com carinho',
        aboutText: 'Nascemos em 2021 numa pequena cozinha em Porto Alegre. Hoje, seguimos produzindo tudo à mão, sem testes em animais e com embalagens recicláveis.',
        shipping: 'Enviamos para todo o Brasil.\nPrazo médio: 3 a 7 dias úteis.\nPagamento via Pix ou cartão.',
        whatsapp: '', email: 'ola@aurora.com.br', instagram: '@aurora.natural', address: 'Porto Alegre, RS',
    },
    render(d) {
        const products = list(d.products).map((p, i) => {
            const img = url(p.image);
            return `<article class="prod rv" style="transition-delay:${(i % 3) * 0.07}s">
              <div class="pimg">${img ? `<img src="${img}" alt="${esc(p.title)}" loading="lazy">` : `<span>${esc(p.emoji || '🛍️')}</span>`}</div>
              <h3>${esc(p.title)}</h3><p>${txt(p.text)}</p>
              <div class="pfoot"><strong>${money(p.price)}</strong>
              <button class="add" data-add data-id="${i}" data-name="${esc(p.title)}" data-price="${num(p.price)}" aria-label="Adicionar ${esc(p.title)} ao carrinho">+ Carrinho</button></div>
            </article>`;
        }).join('');
        return page(d, {
            title: d.brand,
            font: 'Fraunces:opsz,wght@9..144,500;9..144,700&family=DM+Sans:wght@400;500;700',
            fontCss: '"DM Sans",system-ui,sans-serif',
            vars: '--bg:#fdf8f5;--fg:#2a2230;--line:rgba(42,34,48,.12);--navbg:rgba(253,248,245,.8);--inbg:#fff;--r-btn:14px',
            css: `
h1,h2,h3,.logo{font-family:Fraunces,serif}
.badge{background:var(--a);color:#fff;text-align:center;font-size:13px;padding:8px;font-weight:500}
.hero{padding:70px 0 90px}
.hero .wrap{display:grid;grid-template-columns:1.1fr 1fr;gap:50px;align-items:center}
.hero h1{font-size:clamp(40px,6vw,74px);line-height:1.02;letter-spacing:-.02em}
.hero p{font-size:18px;opacity:.75;margin:22px 0 32px;max-width:480px}
.art{aspect-ratio:1;border-radius:40% 60% 55% 45%/50% 45% 55% 50%;background:linear-gradient(135deg,var(--a),var(--b));display:grid;place-items:center;font-size:clamp(90px,14vw,160px);animation:morph 10s ease-in-out infinite;box-shadow:0 40px 80px -30px var(--a)}
@keyframes morph{50%{border-radius:55% 45% 40% 60%/45% 60% 40% 55%}}
.cart-btn{position:relative;width:44px;height:44px;border-radius:12px;border:1px solid var(--line);background:#fff;cursor:pointer;font-size:18px}
.cart-btn b{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--a);color:#fff;font-size:11px;display:grid;place-items:center}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:40px}
.prod{background:#fff;border:1px solid var(--line);border-radius:22px;padding:16px;display:flex;flex-direction:column;transition:transform .3s,box-shadow .3s}
.prod:hover{transform:translateY(-4px);box-shadow:0 24px 50px -24px rgba(42,34,48,.35)}
.pimg{aspect-ratio:1;border-radius:16px;background:color-mix(in srgb,var(--b) 18%,#fff);display:grid;place-items:center;font-size:72px;overflow:hidden;margin-bottom:16px}
.pimg img{width:100%;height:100%;object-fit:cover}
.prod h3{font-size:20px}.prod p{font-size:14px;opacity:.65;margin:4px 0 16px;flex:1}
.pfoot{display:flex;justify-content:space-between;align-items:center;gap:10px}
.pfoot strong{font-size:19px}
.add{height:40px;padding:0 16px;border-radius:12px;border:0;background:var(--fg);color:#fff;cursor:pointer;font-weight:500;transition:background .2s}
.add:hover{background:var(--a)}.add.done{background:#2e9e6a}
.about{display:grid;grid-template-columns:1fr 1fr;gap:50px}
.about .box{background:#fff;border:1px solid var(--line);border-radius:22px;padding:28px;line-height:1.9}
.drawer{position:fixed;inset:0;z-index:60;pointer-events:none}
.drawer .shade{position:absolute;inset:0;background:rgba(20,10,20,.4);opacity:0;transition:opacity .3s}
.drawer .panel{position:absolute;top:0;right:0;bottom:0;width:min(420px,100%);background:var(--bg);padding:24px;display:flex;flex-direction:column;transform:translateX(100%);transition:transform .4s cubic-bezier(.22,1,.36,1)}
.drawer.open{pointer-events:auto}.drawer.open .shade{opacity:1}.drawer.open .panel{transform:none}
.drawer h2{display:flex;justify-content:space-between;align-items:center;font-size:26px}
.drawer h2 button{border:0;background:none;font-size:26px;cursor:pointer}
.items{flex:1;overflow:auto;margin:20px 0;display:grid;gap:12px;align-content:start}
.item{display:grid;grid-template-columns:1fr auto;gap:6px;padding:14px;border:1px solid var(--line);border-radius:14px;background:#fff}
.qty{display:flex;align-items:center;gap:8px}
.qty button{width:28px;height:28px;border-radius:8px;border:1px solid var(--line);background:none;cursor:pointer}
.empty{opacity:.6;text-align:center;padding:40px 0}
.total{display:flex;justify-content:space-between;font-size:20px;font-weight:700;margin-bottom:14px}
@media(max-width:820px){.hero .wrap,.about{grid-template-columns:1fr}.grid{grid-template-columns:repeat(2,1fr)}.art{max-width:320px;margin:0 auto}}
@media(max-width:520px){.grid{grid-template-columns:1fr}}`,
            body: `
${d.badge ? `<div class="badge">${esc(d.badge)}</div>` : ''}
${navBar(d, [['produtos', 'Produtos'], ['sobre', 'Sobre'], ['contato', 'Contato']], '<li><button class="cart-btn" data-open-cart aria-label="Abrir carrinho">🛒<b data-count>0</b></button></li>')}
<header class="hero" id="top"><div class="wrap">
  <div><h1 class="rv">${txt(d.headline)}</h1><p class="rv">${txt(d.subtitle)}</p><a href="#produtos" class="btn rv">${esc(d.ctaText || 'Comprar')} →</a></div>
  <div class="art rv">${esc(list(d.products)[0]?.emoji || '🌸')}</div>
</div></header>
<section id="produtos"><div class="wrap">
  <h2 class="h-sec rv">${esc(d.productsTitle)}</h2>
  <div class="grid">${products}</div>
</div></section>
<section id="sobre"><div class="wrap about">
  <div class="rv"><h2 class="h-sec">${esc(d.aboutTitle)}</h2><div class="sub">${paras(d.aboutText)}</div></div>
  <div class="box rv" id="contato"><strong>Entrega e pagamento</strong><br>${txt(d.shipping)}</div>
</div></section>
${footer(d)}
<div class="drawer" id="drawer" aria-hidden="true"><div class="shade" data-close-cart></div>
  <aside class="panel" role="dialog" aria-label="Carrinho">
    <h2>Seu carrinho <button data-close-cart aria-label="Fechar">×</button></h2>
    <div class="items" id="items"></div>
    <div class="total"><span>Total</span><span id="total">R$ 0,00</span></div>
    <button class="btn" id="checkout">Finalizar pedido</button>
  </aside>
</div>`,
            js: `
(function(){
  var KEY = 'adt-cart-' + document.title, cart = adtStore.get(KEY) || [];
  var brl = function(v){ return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  var drawer = document.getElementById('drawer'), itemsEl = document.getElementById('items');
  function draw(){
    var n = 0, t = 0;
    itemsEl.innerHTML = '';
    cart.forEach(function(it, i){
      n += it.q; t += it.q * it.p;
      var el = document.createElement('div'); el.className = 'item';
      el.innerHTML = '<strong></strong><span>' + brl(it.q * it.p) + '</span><div class="qty"><button data-m="' + i + '">−</button><span>' + it.q + '</span><button data-p="' + i + '">+</button></div>';
      el.querySelector('strong').textContent = it.n;
      itemsEl.appendChild(el);
    });
    if (!cart.length) itemsEl.innerHTML = '<p class="empty">Seu carrinho está vazio.</p>';
    document.querySelectorAll('[data-count]').forEach(function(b){ b.textContent = n; });
    document.getElementById('total').textContent = brl(t);
    adtStore.set(KEY, cart);
  }
  function open(v){ drawer.classList.toggle('open', v); drawer.setAttribute('aria-hidden', String(!v)); }
  document.querySelectorAll('[data-open-cart]').forEach(function(b){ b.onclick = function(){ open(true); }; });
  document.querySelectorAll('[data-close-cart]').forEach(function(b){ b.onclick = function(){ open(false); }; });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') open(false); });
  document.querySelectorAll('[data-add]').forEach(function(b){
    b.onclick = function(){
      var found = cart.find(function(x){ return x.n === b.dataset.name; });
      if (found) found.q++; else cart.push({ n: b.dataset.name, p: +b.dataset.price, q: 1 });
      draw(); b.classList.add('done'); b.textContent = '✓ Adicionado';
      setTimeout(function(){ b.classList.remove('done'); b.textContent = '+ Carrinho'; }, 1200);
    };
  });
  itemsEl.onclick = function(e){
    var m = e.target.dataset.m, p = e.target.dataset.p;
    if (p !== undefined) cart[p].q++;
    if (m !== undefined) { cart[m].q--; if (!cart[m].q) cart.splice(m, 1); }
    draw();
  };
  document.getElementById('checkout').onclick = function(){
    if (!cart.length) return;
    var t = 0, lines = cart.map(function(it){ t += it.q * it.p; return it.q + 'x ' + it.n + ' — ' + brl(it.q * it.p); });
    adtSend('Novo pedido — ' + document.title, lines.join('\\n') + '\\n\\nTotal: ' + brl(t));
  };
  draw();
})();`,
        });
    },
};

/* =========================================================
   3) RESTAURANTE BRASA — cardápio com abas + reserva
   ========================================================= */
const brasa = {
    name: 'Restaurante Brasa', cat: 'negocios', tag: 'Negócios', desc: 'Cardápio e reservas',
    schema: [
        {
            group: 'Topo', icon: 'fa-star', fields: [
                { key: 'tagline', label: 'Frase acima do título', type: 'text' },
                { key: 'headline', label: 'Título principal', type: 'textarea' },
                { key: 'subtitle', label: 'Subtítulo', type: 'textarea' },
                { key: 'heroImage', label: 'Foto de fundo (link, opcional)', type: 'text' },
            ],
        },
        {
            group: 'Cardápio', icon: 'fa-utensils', fields: [
                {
                    key: 'menu', label: 'Pratos', type: 'list', itemLabel: 'Prato', fields: [
                        { key: 'title', label: 'Nome', type: 'text' },
                        { key: 'category', label: 'Categoria (ex.: Entradas)', type: 'text' },
                        { key: 'price', label: 'Preço (R$)', type: 'text' },
                        { key: 'text', label: 'Descrição', type: 'textarea' },
                    ],
                },
            ],
        },
        {
            group: 'Sobre e horários', icon: 'fa-clock', fields: [
                { key: 'aboutTitle', label: 'Título', type: 'text' },
                { key: 'aboutText', label: 'Texto', type: 'textarea' },
                { key: 'hours', label: 'Horários', type: 'textarea' },
            ],
        },
        ...COMMON,
    ],
    defaults: {
        brand: 'Brasa', accent: '#ff7a3d', accent2: '#ffb347',
        tagline: 'Parrilla • Cozinha de fogo',
        headline: 'O sabor que só o fogo de verdade dá.',
        subtitle: 'Carnes selecionadas, lenha de eucalipto e receitas da fronteira gaúcha.',
        heroImage: '',
        menu: [
            { title: 'Provoleta na brasa', category: 'Entradas', price: '42,00', text: 'Queijo provolone tostado com orégano e azeite.' },
            { title: 'Pão de alho da casa', category: 'Entradas', price: '24,00', text: 'Massa de fermentação natural com manteiga de ervas.' },
            { title: 'Bife de chorizo 400g', category: 'Carnes', price: '118,00', text: 'Corte argentino com chimichurri e sal de parrilla.' },
            { title: 'Costela 12 horas', category: 'Carnes', price: '96,00', text: 'Assada lentamente, desmanchando, com farofa de bacon.' },
            { title: 'Picanha na tábua', category: 'Carnes', price: '134,00', text: 'Serve duas pessoas. Acompanha mandioca e vinagrete.' },
            { title: 'Pudim de doce de leite', category: 'Sobremesas', price: '28,00', text: 'Receita da vó, com calda de caramelo.' },
            { title: 'Abacaxi na brasa', category: 'Sobremesas', price: '26,00', text: 'Com canela, sorvete de creme e mel.' },
        ],
        aboutTitle: 'Nossa história',
        aboutText: 'Desde 2015 acendemos o fogo todos os dias às 10h da manhã. Nosso churrasco é feito do jeito antigo: paciência, lenha boa e carne de qualidade.',
        hours: 'Terça a sexta: 18h às 23h\nSábado: 12h às 23h30\nDomingo: 12h às 16h',
        whatsapp: '', email: 'reservas@brasa.com.br', instagram: '@brasa.parrilla', address: 'Rua da Praia, 1000 — Porto Alegre',
    },
    render(d) {
        const items = list(d.menu);
        const cats = [...new Set(items.map((m) => (m.category || 'Pratos').trim()))];
        const menu = items.map((m) => `
            <div class="dish" data-cat="${esc((m.category || 'Pratos').trim())}">
              <div><h3>${esc(m.title)}</h3><p>${txt(m.text)}</p></div>
              <span class="dots"></span><strong>${money(m.price)}</strong>
            </div>`).join('');
        const bg = url(d.heroImage);
        return page(d, {
            title: `${d.brand} — ${d.tagline}`,
            font: 'Playfair+Display:wght@500;700&family=Inter:wght@400;500;600',
            fontCss: 'Inter,system-ui,sans-serif',
            vars: '--bg:#120b07;--fg:#f6ece4;--line:rgba(246,236,228,.12);--navbg:rgba(18,11,7,.75);--inbg:rgba(255,255,255,.04);--on-a:#120b07;--r-btn:6px',
            css: `
h1,h2,h3,.logo{font-family:"Playfair Display",serif}
.hero{min-height:90vh;display:grid;align-items:end;padding-bottom:90px;position:relative;overflow:hidden;
  background:${bg ? `linear-gradient(to top,var(--bg) 5%,rgba(18,11,7,.45)),url("${bg}") center/cover` : 'radial-gradient(60% 50% at 70% 40%,color-mix(in srgb,var(--a) 55%,transparent),transparent 70%),radial-gradient(40% 40% at 30% 70%,color-mix(in srgb,var(--b) 40%,transparent),transparent 70%),var(--bg)'}}
.embers span{position:absolute;bottom:-10px;width:4px;height:4px;border-radius:50%;background:var(--b);box-shadow:0 0 10px var(--a);animation:rise linear infinite;opacity:0}
@keyframes rise{0%{transform:translateY(0);opacity:0}10%{opacity:1}100%{transform:translateY(-90vh) translateX(40px);opacity:0}}
.tag{text-transform:uppercase;letter-spacing:.3em;font-size:12px;color:var(--b)}
.hero h1{font-size:clamp(44px,7.5vw,96px);line-height:1;max-width:820px;margin:16px 0 20px}
.hero p{max-width:520px;opacity:.8;font-size:18px;margin-bottom:30px}
.tabs{display:flex;gap:10px;flex-wrap:wrap;margin:30px 0 20px}
.tabs button{padding:10px 20px;border:1px solid var(--line);background:none;border-radius:6px;cursor:pointer;transition:all .2s}
.tabs button.on{background:var(--a);border-color:var(--a);color:#120b07;font-weight:600}
.menu{display:grid;grid-template-columns:1fr 1fr;gap:6px 60px}
.dish{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:baseline;padding:18px 0;border-bottom:1px solid var(--line)}
.dish h3{font-size:21px}.dish p{font-size:14px;opacity:.6;max-width:340px}
.dots{border-bottom:1px dotted var(--line);transform:translateY(-6px)}
.dish strong{color:var(--b);font-size:18px}
.dish.hide{display:none}
.split{display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:start}
.card{border:1px solid var(--line);border-radius:10px;padding:30px;background:rgba(255,255,255,.03)}
.card form{display:grid;gap:14px}
.row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
.hours{margin-top:24px;line-height:2;color:var(--b)}
@media(max-width:820px){.menu,.split{grid-template-columns:1fr}.row3{grid-template-columns:1fr 1fr}}`,
            body: `
${navBar(d, [['cardapio', 'Cardápio'], ['sobre', 'Sobre'], ['reservas', 'Reservas']])}
<header class="hero" id="top"><div class="embers">${Array.from({ length: 18 }, (_, i) => `<span style="left:${(i * 53) % 100}%;animation-duration:${6 + (i % 5)}s;animation-delay:${(i * 0.7) % 6}s"></span>`).join('')}</div>
<div class="wrap" style="position:relative">
  <span class="tag rv">${esc(d.tagline)}</span>
  <h1 class="rv">${txt(d.headline)}</h1>
  <p class="rv">${txt(d.subtitle)}</p>
  <div class="rv" style="display:flex;gap:12px;flex-wrap:wrap"><a href="#reservas" class="btn">Reservar mesa</a><a href="#cardapio" class="btn ghost">Ver cardápio</a></div>
</div></header>
<section id="cardapio"><div class="wrap">
  <h2 class="h-sec rv">Cardápio</h2>
  <div class="tabs rv" role="tablist"><button class="on" data-tab="*">Todos</button>${cats.map((c) => `<button data-tab="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <div class="menu rv">${menu}</div>
</div></section>
<section id="sobre"><div class="wrap split">
  <div class="rv"><h2 class="h-sec">${esc(d.aboutTitle)}</h2><div class="sub">${paras(d.aboutText)}</div>
    <div class="hours">${txt(d.hours)}</div>
    ${d.address ? `<p style="margin-top:18px"><a class="btn ghost" href="${mapsLink(d.address)}" target="_blank" rel="noopener">📍 Como chegar</a></p>` : ''}</div>
  <div class="card rv" id="reservas"><h2 class="h-sec" style="font-size:30px">Reserve sua mesa</h2>
    <form data-send="Pedido de reserva — ${esc(d.brand)}">
      <label class="field">Nome<input name="Nome" required></label>
      <div class="row3"><label class="field">Data<input type="date" name="Data" required></label><label class="field">Horário<input type="time" name="Horário" required></label><label class="field">Pessoas<input type="number" name="Pessoas" min="1" max="30" value="2" required></label></div>
      <label class="field">Observações<textarea name="Observações" rows="3" placeholder="Aniversário, cadeirinha, alergias..."></textarea></label>
      <button class="btn" type="submit">Solicitar reserva</button>
      <p class="ok" hidden>Pedido pronto! Confirme o envio na janela que abriu.</p>
    </form></div>
</div></section>
${footer(d)}`,
            js: `
document.querySelectorAll('[data-tab]').forEach(function(t){
  t.onclick = function(){
    document.querySelectorAll('[data-tab]').forEach(function(x){ x.classList.toggle('on', x === t); });
    document.querySelectorAll('.dish').forEach(function(dh){ dh.classList.toggle('hide', t.dataset.tab !== '*' && dh.dataset.cat !== t.dataset.tab); });
  };
});`,
        });
    },
};

/* =========================================================
   4) STARTUP ORBIT — recursos + preços mensal/anual
   ========================================================= */
const orbit = {
    name: 'Startup Orbit', cat: 'negocios', tag: 'Negócios', desc: 'Landing de produto SaaS',
    schema: [
        {
            group: 'Topo', icon: 'fa-star', fields: [
                { key: 'badge', label: 'Selo', type: 'text' },
                { key: 'headline', label: 'Título principal', type: 'textarea' },
                { key: 'subtitle', label: 'Subtítulo', type: 'textarea' },
                { key: 'ctaText', label: 'Texto do botão', type: 'text' },
                { key: 'ctaLink', label: 'Link do botão (opcional)', type: 'text', hint: 'Se vazio, leva para os planos.' },
            ],
        },
        {
            group: 'Recursos', icon: 'fa-bolt', fields: [
                {
                    key: 'features', label: 'Recursos', type: 'list', itemLabel: 'Recurso', fields: [
                        { key: 'icon', label: 'Emoji', type: 'text' },
                        { key: 'title', label: 'Título', type: 'text' },
                        { key: 'text', label: 'Descrição', type: 'textarea' },
                    ],
                },
            ],
        },
        {
            group: 'Planos', icon: 'fa-tags', fields: [
                { key: 'yearlyDiscount', label: 'Desconto no plano anual (%)', type: 'text' },
                {
                    key: 'plans', label: 'Planos', type: 'list', itemLabel: 'Plano', fields: [
                        { key: 'title', label: 'Nome', type: 'text' },
                        { key: 'price', label: 'Preço mensal (R$)', type: 'text' },
                        { key: 'text', label: 'Itens incluídos (um por linha)', type: 'textarea' },
                        { key: 'highlight', label: 'Destacar? (escreva "sim")', type: 'text' },
                    ],
                },
            ],
        },
        ...COMMON,
    ],
    defaults: {
        brand: 'Orbit', accent: '#4f8cff', accent2: '#8b5cf6',
        badge: '🚀 Novo: integração com WhatsApp',
        headline: 'Gestão de clientes que gira sozinha.',
        subtitle: 'CRM simples para pequenas empresas: funil de vendas, follow-ups automáticos e relatórios em tempo real.',
        ctaText: 'Começar grátis', ctaLink: '',
        features: [
            { icon: '⚡', title: 'Automação', text: 'Follow-ups e lembretes enviados no momento certo, sem esforço.' },
            { icon: '📊', title: 'Relatórios', text: 'Veja vendas, conversão e metas em um painel claro.' },
            { icon: '🔗', title: 'Integrações', text: 'Conecte WhatsApp, e-mail, planilhas e mais de 30 apps.' },
            { icon: '🔒', title: 'Segurança', text: 'Dados criptografados e backups diários automáticos.' },
            { icon: '📱', title: 'App mobile', text: 'Acompanhe tudo pelo celular, de onde estiver.' },
            { icon: '🤝', title: 'Suporte humano', text: 'Time brasileiro pronto para ajudar por chat.' },
        ],
        yearlyDiscount: '20',
        plans: [
            { title: 'Starter', price: '0', text: '1 usuário\n100 contatos\nFunil básico', highlight: '' },
            { title: 'Pro', price: '79', text: '5 usuários\nContatos ilimitados\nAutomações\nRelatórios', highlight: 'sim' },
            { title: 'Business', price: '199', text: 'Usuários ilimitados\nAPI e integrações\nGerente de conta', highlight: '' },
        ],
        whatsapp: '', email: 'vendas@orbit.app', instagram: '', address: '',
    },
    render(d) {
        const disc = Math.min(90, Math.max(0, num(d.yearlyDiscount)));
        const cta = url(d.ctaLink) || '#planos';
        const feats = list(d.features).map((f, i) => `
            <div class="feat rv" style="transition-delay:${(i % 3) * 0.07}s"><span class="ico">${esc(f.icon || '✦')}</span><h3>${esc(f.title)}</h3><p>${txt(f.text)}</p></div>`).join('');
        const plans = list(d.plans).map((p) => {
            const m = num(p.price);
            const hi = /^s/i.test(String(p.highlight ?? '').trim());
            const lis = String(p.text ?? '').split('\n').filter((l) => l.trim()).map((l) => `<li>${esc(l)}</li>`).join('');
            return `<div class="plan rv${hi ? ' hi' : ''}">${hi ? '<span class="pop">Mais popular</span>' : ''}
              <h3>${esc(p.title)}</h3>
              <div class="price" data-m="${m}" data-y="${(m * (1 - disc / 100)).toFixed(2)}"><strong>${m ? money(m) : 'Grátis'}</strong>${m ? '<span>/mês</span>' : ''}</div>
              <ul>${lis}</ul>
              <button class="btn${hi ? '' : ' ghost'}" data-plan="${esc(p.title)}">Escolher ${esc(p.title)}</button></div>`;
        }).join('');
        return page(d, {
            title: `${d.brand} — ${String(d.headline ?? '').split('\n')[0]}`,
            font: 'Inter:wght@400;500;600;800',
            fontCss: 'Inter,system-ui,sans-serif',
            vars: '--bg:#070b18;--fg:#eef2ff;--line:rgba(238,242,255,.1);--navbg:rgba(7,11,24,.7);--inbg:rgba(255,255,255,.04)',
            css: `
.hero{padding:110px 0 80px;text-align:center;position:relative;overflow:hidden}
.hero::before{content:"";position:absolute;inset:0;background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse at 50% 30%,#000 20%,transparent 70%);-webkit-mask-image:radial-gradient(ellipse at 50% 30%,#000 20%,transparent 70%)}
.planet{position:absolute;left:50%;top:62%;width:min(900px,140vw);aspect-ratio:1;translate:-50% 0;border-radius:50%;background:radial-gradient(circle at 50% 0%,color-mix(in srgb,var(--a) 70%,#fff),var(--b) 30%,transparent 60%);opacity:.5;filter:blur(2px)}
.hero .wrap{position:relative}
.pill{display:inline-block;padding:7px 16px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.05);font-size:14px}
.hero h1{font-size:clamp(40px,6.5vw,80px);line-height:1.02;letter-spacing:-.04em;font-weight:800;max-width:860px;margin:22px auto}
.hero h1 em{font-style:normal;background:linear-gradient(90deg,var(--a),var(--b));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{max-width:580px;margin:0 auto 34px;opacity:.7;font-size:18px}
.mock{margin:70px auto 0;max-width:900px;aspect-ratio:16/8;border-radius:18px;border:1px solid var(--line);background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02));backdrop-filter:blur(10px);padding:18px;display:grid;grid-template-columns:180px 1fr;gap:16px;box-shadow:0 50px 100px -30px rgba(0,0,0,.8)}
.mock .side{border-radius:10px;background:rgba(255,255,255,.05)}
.mock .main{display:grid;grid-template-rows:auto 1fr;gap:16px}
.mock .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.mock .kpis i{height:64px;border-radius:10px;background:rgba(255,255,255,.06)}
.mock .chart{border-radius:10px;background:linear-gradient(180deg,color-mix(in srgb,var(--a) 35%,transparent),transparent);clip-path:polygon(0 80%,12% 60%,25% 68%,40% 40%,55% 50%,70% 22%,85% 30%,100% 8%,100% 100%,0 100%)}
.feats{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:44px}
.feat{padding:28px;border-radius:18px;border:1px solid var(--line);background:rgba(255,255,255,.03);transition:border-color .3s,transform .3s}
.feat:hover{border-color:var(--a);transform:translateY(-4px)}
.ico{font-size:28px}.feat h3{margin:14px 0 6px;font-size:19px}.feat p{opacity:.65;font-size:15px}
.center{text-align:center}.center .sub{margin:0 auto}
.toggle{display:inline-flex;margin:30px auto 0;padding:5px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.04)}
.toggle button{padding:9px 20px;border-radius:999px;border:0;background:none;cursor:pointer;font-weight:500}
.toggle button.on{background:var(--fg);color:var(--bg)}
.toggle small{color:var(--a);font-weight:600}
.toggle button.on small{color:var(--b)}
.plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;margin-top:40px;align-items:stretch}
.plan{position:relative;padding:32px 28px;border-radius:20px;border:1px solid var(--line);background:rgba(255,255,255,.03);display:flex;flex-direction:column;text-align:left}
.plan.hi{border-color:var(--a);background:linear-gradient(180deg,color-mix(in srgb,var(--a) 14%,transparent),rgba(255,255,255,.02));box-shadow:0 30px 70px -30px var(--a)}
.pop{position:absolute;top:-12px;left:28px;padding:4px 12px;border-radius:999px;background:var(--a);font-size:12px;font-weight:600}
.price{margin:14px 0 20px}.price strong{font-size:40px;letter-spacing:-.03em}.price span{opacity:.6}
.plan ul{list-style:none;display:grid;gap:10px;margin-bottom:28px;flex:1}
.plan li::before{content:"✓ ";color:var(--a);font-weight:700}
.cta{text-align:center;padding:70px 30px;border-radius:26px;background:linear-gradient(135deg,var(--a),var(--b))}
.cta .btn{background:#fff;color:#070b18}
@media(max-width:820px){.feats{grid-template-columns:1fr}.mock{grid-template-columns:1fr}.mock .side{display:none}}`,
            body: `
${navBar(d, [['recursos', 'Recursos'], ['planos', 'Planos'], ['contato', 'Contato']])}
<header class="hero" id="top"><div class="planet"></div><div class="wrap">
  ${d.badge ? `<span class="pill rv">${esc(d.badge)}</span>` : ''}
  <h1 class="rv">${txt(d.headline).replace(/^(.*?)(\S+)(\.?)$/s, '$1<em>$2</em>$3')}</h1>
  <p class="rv">${txt(d.subtitle)}</p>
  <div class="rv" style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><a class="btn" href="${cta}">${esc(d.ctaText || 'Começar')}</a><a class="btn ghost" href="#recursos">Ver recursos</a></div>
  <div class="mock rv"><div class="side"></div><div class="main"><div class="kpis"><i></i><i></i><i></i></div><div class="chart"></div></div></div>
</div></header>
<section id="recursos"><div class="wrap center">
  <h2 class="h-sec rv">Tudo que você precisa</h2><p class="sub rv">Ferramentas poderosas, interface simples.</p>
  <div class="feats" style="text-align:left">${feats}</div>
</div></section>
<section id="planos"><div class="wrap center">
  <h2 class="h-sec rv">Planos para cada fase</h2><p class="sub rv">Comece grátis. Mude quando quiser.</p>
  ${disc ? `<div class="toggle rv" role="group"><button class="on" data-bill="m">Mensal</button><button data-bill="y">Anual <small>-${disc}%</small></button></div>` : ''}
  <div class="plans">${plans}</div>
</div></section>
<section id="contato"><div class="wrap"><div class="cta rv">
  <h2 class="h-sec">Pronto para decolar?</h2><p style="opacity:.9;margin-bottom:26px">Fale com nosso time e ganhe 14 dias grátis no plano Pro.</p>
  <button class="btn" data-sales>Falar com vendas</button>
</div></div></section>
${footer(d)}`,
            js: `
(function(){
  var brl = function(v){ return (+v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  var bill = 'm';
  document.querySelectorAll('[data-bill]').forEach(function(b){
    b.onclick = function(){
      bill = b.dataset.bill;
      document.querySelectorAll('[data-bill]').forEach(function(x){ x.classList.toggle('on', x === b); });
      document.querySelectorAll('.price').forEach(function(p){
        var v = +p.dataset[bill]; if (!+p.dataset.m) return;
        p.querySelector('strong').textContent = brl(v);
      });
    };
  });
  document.querySelectorAll('[data-sales]').forEach(function(b){
    b.onclick = function(){ adtSend('Contato comercial — ' + document.title, 'Olá! Gostaria de agendar uma demonstração.'); };
  });
  document.querySelectorAll('[data-plan]').forEach(function(b){
    b.onclick = function(){
      var price = b.parentElement.querySelector('.price strong').textContent;
      adtSend('Novo cliente — plano ' + b.dataset.plan, 'Plano: ' + b.dataset.plan + '\\nCobrança: ' + (bill === 'm' ? 'mensal' : 'anual') + '\\nValor: ' + price + '/mês');
    };
  });
})();`,
        });
    },
};

/* =========================================================
   5) BLOG PAPEL — busca, categorias e leitura do post
   ========================================================= */
const papel = {
    name: 'Blog Papel', cat: 'criativo', tag: 'Criativo', desc: 'Leitura limpa e editorial',
    schema: [
        {
            group: 'Topo', icon: 'fa-star', fields: [
                { key: 'tagline', label: 'Descrição do blog', type: 'text' },
                { key: 'headline', label: 'Texto de boas-vindas', type: 'textarea' },
            ],
        },
        {
            group: 'Posts', icon: 'fa-newspaper', fields: [
                {
                    key: 'posts', label: 'Posts', type: 'list', itemLabel: 'Post', fields: [
                        { key: 'title', label: 'Título', type: 'text' },
                        { key: 'category', label: 'Categoria', type: 'text' },
                        { key: 'date', label: 'Data', type: 'text' },
                        { key: 'image', label: 'Imagem de capa (link, opcional)', type: 'text' },
                        { key: 'text', label: 'Texto completo (linha em branco = novo parágrafo)', type: 'textarea', rows: 8 },
                    ],
                },
            ],
        },
        {
            group: 'Autor', icon: 'fa-feather', fields: [
                { key: 'aboutTitle', label: 'Nome do autor', type: 'text' },
                { key: 'aboutText', label: 'Mini bio', type: 'textarea' },
            ],
        },
        ...COMMON,
    ],
    defaults: {
        brand: 'Caderno', accent: '#c2410c', accent2: '#1f2937',
        tagline: 'Ensaios sobre design, tecnologia e vida simples',
        headline: 'Um blog para ler devagar.\nNovos textos toda quinta-feira.',
        posts: [
            { title: 'O poder do espaço em branco', category: 'Design', date: '04 dez 2026', image: '', text: 'O espaço em branco não é vazio, é respiro.\n\nQuando damos espaço aos elementos, cada um deles ganha importância. O leitor entende melhor, cansa menos e lembra mais.\n\nComece removendo, não adicionando.' },
            { title: 'Por que voltei a escrever à mão', category: 'Vida', date: '27 nov 2026', image: '', text: 'Há um ano troquei o aplicativo de notas por um caderno simples.\n\nA lentidão da caneta me obrigou a pensar antes de escrever. Minhas ideias ficaram mais claras, e minhas listas, menores.' },
            { title: 'Sites rápidos são sites gentis', category: 'Tecnologia', date: '20 nov 2026', image: '', text: 'Cada segundo de carregamento é um pedido de paciência ao visitante.\n\nImagens otimizadas, menos scripts e fontes bem escolhidas fazem mais pelo seu site do que qualquer animação.' },
            { title: 'Tipografia para iniciantes', category: 'Design', date: '13 nov 2026', image: '', text: 'Escolha no máximo duas fontes. Use tamanhos generosos. Cuide do espaçamento entre linhas.\n\nCom essas três regras, qualquer texto fica mais bonito.' },
        ],
        aboutTitle: 'Marina Duarte',
        aboutText: 'Designer e escritora. Escrevo sobre fazer menos e melhor.',
        whatsapp: '', email: 'marina@caderno.blog', instagram: '@caderno.blog', address: '',
    },
    render(d) {
        const posts = list(d.posts);
        const cats = [...new Set(posts.map((p) => (p.category || 'Geral').trim()))];
        const cards = posts.map((p, i) => {
            const img = url(p.image);
            const first = String(p.text ?? '').split(/\n{2,}/)[0];
            return `<article class="post rv" data-i="${i}" data-cat="${esc((p.category || 'Geral').trim())}" data-q="${esc(`${p.title} ${p.text} ${p.category}`.toLowerCase())}" tabindex="0">
              ${img ? `<img src="${img}" alt="" loading="lazy">` : ''}
              <div class="meta">${esc(p.category)} · ${esc(p.date)}</div>
              <h2>${esc(p.title)}</h2><p>${txt(first.length > 180 ? first.slice(0, 180) + '…' : first)}</p>
              <span class="more">Ler texto →</span>
              <template>${img ? `<img src="${img}" alt="">` : ''}<div class="meta">${esc(p.category)} · ${esc(p.date)}</div><h1>${esc(p.title)}</h1>${paras(p.text)}</template>
            </article>`;
        }).join('');
        return page(d, {
            title: `${d.brand} — ${d.tagline}`,
            font: 'Newsreader:opsz,wght@6..72,400;6..72,600&family=Inter:wght@400;500',
            fontCss: 'Newsreader,Georgia,serif',
            vars: '--bg:#f6f3ec;--fg:#1d1b18;--line:rgba(29,27,24,.14);--navbg:rgba(246,243,236,.85);--inbg:#fff;--r-btn:4px',
            css: `
.nav,.meta,.tools,.btn,.field,.foot,.chip{font-family:Inter,system-ui,sans-serif}
.logo{font-family:Newsreader,serif;font-size:26px;font-style:italic}
.intro{padding:80px 0 40px;border-bottom:1px solid var(--line)}
.intro small{font-family:Inter,sans-serif;text-transform:uppercase;letter-spacing:.2em;font-size:12px;color:var(--a)}
.intro h1{font-size:clamp(34px,5vw,58px);line-height:1.1;font-weight:400;max-width:780px;margin-top:12px}
.tools{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:28px 0}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{padding:7px 14px;border-radius:999px;border:1px solid var(--line);background:none;cursor:pointer;font-size:13px}
.chip.on{background:var(--fg);color:var(--bg)}
.tools input{padding:10px 14px;border:1px solid var(--line);border-radius:999px;background:#fff;min-width:240px;outline:none}
.layout{display:grid;grid-template-columns:1fr 300px;gap:60px;padding-bottom:80px}
.posts{display:grid}
.post{padding:32px 0;border-bottom:1px solid var(--line);cursor:pointer;outline:none}
.post img{width:100%;aspect-ratio:2/1;object-fit:cover;border-radius:6px;margin-bottom:18px}
.meta{font-size:12px;text-transform:uppercase;letter-spacing:.12em;color:var(--a)}
.post h2{font-size:32px;line-height:1.15;margin:8px 0 10px;font-weight:600;transition:color .2s}
.post:hover h2,.post:focus-visible h2{color:var(--a)}
.post p{font-size:19px;opacity:.75}
.more{display:inline-block;margin-top:12px;font-family:Inter,sans-serif;font-size:14px;font-weight:500}
.none{padding:40px 0;opacity:.6}
aside .box{position:sticky;top:96px;padding:26px;border:1px solid var(--line);border-radius:8px;background:#fff}
aside h3{font-size:22px}aside p{opacity:.75;margin:6px 0 20px}
aside form{display:grid;gap:10px}
.modal{position:fixed;inset:0;z-index:60;background:rgba(29,27,24,.5);display:none;place-items:start center;overflow:auto;padding:40px 16px}
.modal.open{display:grid}
.reader{position:relative;max-width:720px;width:100%;background:var(--bg);border-radius:10px;padding:48px clamp(22px,6vw,64px);font-size:20px;line-height:1.75}
.reader h1{font-size:clamp(32px,5vw,46px);line-height:1.1;margin:10px 0 24px}
.reader p+p{margin-top:18px}
.reader img{width:100%;border-radius:6px;margin-bottom:24px}
.close{position:absolute;top:14px;right:14px;width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:none;cursor:pointer;font-size:20px}
@media(max-width:860px){.layout{grid-template-columns:1fr}.tools input{min-width:0;width:100%}}`,
            body: `
${navBar(d, [['posts', 'Textos'], ['autor', 'Sobre'], ['newsletter', 'Newsletter']])}
<header class="intro" id="top"><div class="wrap"><small class="rv">${esc(d.tagline)}</small><h1 class="rv">${txt(d.headline)}</h1></div></header>
<main class="wrap" id="posts">
  <div class="tools"><div class="chips"><button class="chip on" data-c="*">Todos</button>${cats.map((c) => `<button class="chip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <input type="search" id="q" placeholder="Buscar textos…" aria-label="Buscar"></div>
  <div class="layout">
    <div class="posts">${cards}<p class="none" hidden>Nenhum texto encontrado.</p></div>
    <aside id="autor"><div class="box rv"><h3>${esc(d.aboutTitle)}</h3><p>${txt(d.aboutText)}</p>
      <form data-send="Nova inscrição na newsletter" id="newsletter"><label class="field">Receba os textos por e-mail<input type="email" name="E-mail" placeholder="seu@email.com" required></label><button class="btn" type="submit">Assinar</button><p class="ok" hidden>Obrigado! Confirme o envio na janela que abriu.</p></form></div></aside>
  </div>
</main>
<div class="modal" id="modal" role="dialog" aria-modal="true"><article class="reader"><button class="close" aria-label="Fechar">×</button><div id="readerBody"></div></article></div>
${footer(d)}`,
            js: `
(function(){
  var cat = '*', q = '', posts = document.querySelectorAll('.post'), none = document.querySelector('.none');
  function filter(){
    var shown = 0;
    posts.forEach(function(p){ var ok = (cat === '*' || p.dataset.cat === cat) && p.dataset.q.indexOf(q) > -1; p.hidden = !ok; if (ok) shown++; });
    none.hidden = shown > 0;
  }
  document.querySelectorAll('[data-c]').forEach(function(c){ c.onclick = function(){ cat = c.dataset.c; document.querySelectorAll('[data-c]').forEach(function(x){ x.classList.toggle('on', x === c); }); filter(); }; });
  document.getElementById('q').oninput = function(e){ q = e.target.value.toLowerCase().trim(); filter(); };
  var modal = document.getElementById('modal'), body = document.getElementById('readerBody');
  function openPost(p){ body.innerHTML = ''; body.appendChild(p.querySelector('template').content.cloneNode(true)); modal.classList.add('open'); modal.scrollTop = 0; document.body.style.overflow = 'hidden'; }
  function close(){ modal.classList.remove('open'); document.body.style.overflow = ''; }
  posts.forEach(function(p){ p.onclick = function(){ openPost(p); }; p.onkeydown = function(e){ if (e.key === 'Enter') openPost(p); }; });
  modal.onclick = function(e){ if (e.target === modal || e.target.classList.contains('close')) close(); };
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') close(); });
})();`,
        });
    },
};

/* =========================================================
   6) LANDING PULSE — oferta com contagem regressiva e FAQ
   ========================================================= */
const pulse = {
    name: 'Landing Pulse', cat: 'loja', tag: 'Loja', desc: 'Venda um produto em uma página',
    schema: [
        {
            group: 'Oferta', icon: 'fa-star', fields: [
                { key: 'badge', label: 'Selo', type: 'text' },
                { key: 'headline', label: 'Título principal', type: 'textarea' },
                { key: 'subtitle', label: 'Subtítulo', type: 'textarea' },
                { key: 'productEmoji', label: 'Emoji do produto', type: 'text' },
                { key: 'productImage', label: 'Imagem do produto (link, opcional)', type: 'text' },
                { key: 'oldPrice', label: 'Preço "de" (R$)', type: 'text' },
                { key: 'price', label: 'Preço "por" (R$)', type: 'text' },
                { key: 'installments', label: 'Parcelamento (ex.: 12x de R$ 16,58)', type: 'text' },
                { key: 'ctaText', label: 'Texto do botão de compra', type: 'text' },
                { key: 'ctaLink', label: 'Link de pagamento (opcional)', type: 'text', hint: 'Se vazio, o pedido vai para o WhatsApp/e-mail.' },
                { key: 'deadline', label: 'Fim da oferta', type: 'date' },
            ],
        },
        {
            group: 'Benefícios', icon: 'fa-check', fields: [
                {
                    key: 'benefits', label: 'Benefícios', type: 'list', itemLabel: 'Benefício', fields: [
                        { key: 'icon', label: 'Emoji', type: 'text' },
                        { key: 'title', label: 'Título', type: 'text' },
                        { key: 'text', label: 'Descrição', type: 'textarea' },
                    ],
                },
            ],
        },
        {
            group: 'Depoimentos', icon: 'fa-comment', fields: [
                {
                    key: 'testimonials', label: 'Depoimentos', type: 'list', itemLabel: 'Depoimento', fields: [
                        { key: 'title', label: 'Nome', type: 'text' },
                        { key: 'text', label: 'Depoimento', type: 'textarea' },
                    ],
                },
            ],
        },
        {
            group: 'Perguntas frequentes', icon: 'fa-circle-question', fields: [
                {
                    key: 'faq', label: 'Perguntas', type: 'list', itemLabel: 'Pergunta', fields: [
                        { key: 'title', label: 'Pergunta', type: 'text' },
                        { key: 'text', label: 'Resposta', type: 'textarea' },
                    ],
                },
                { key: 'guarantee', label: 'Garantia', type: 'textarea' },
            ],
        },
        ...COMMON,
    ],
    defaults: {
        brand: 'Pulse', accent: '#00e5a0', accent2: '#00b3ff',
        badge: 'Oferta de lançamento',
        headline: 'Fone Pulse Pro: silêncio absoluto, som de estúdio.',
        subtitle: 'Cancelamento de ruído ativo, 40 horas de bateria e conforto para o dia inteiro.',
        productEmoji: '🎧', productImage: '',
        oldPrice: '399,00', price: '199,00', installments: 'ou 12x de R$ 18,90',
        ctaText: 'Quero o meu', ctaLink: '',
        deadline: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10),
        benefits: [
            { icon: '🔇', title: 'Cancelamento de ruído', text: 'Até 35 dB de redução para você focar no que importa.' },
            { icon: '🔋', title: '40h de bateria', text: 'Uma semana de uso com uma carga. 10 min = 5 horas.' },
            { icon: '☁️', title: 'Leve como uma nuvem', text: 'Apenas 220 g com almofadas de espuma viscoelástica.' },
        ],
        testimonials: [
            { title: 'Carla M., São Paulo', text: 'Uso no metrô todos os dias. Parece que o mundo some. Melhor compra do ano!' },
            { title: 'Rafael T., Recife', text: 'A bateria dura muito mesmo. E o som é muito equilibrado.' },
            { title: 'Juliana S., Curitiba', text: 'Confortável para usar o dia inteiro em home office.' },
        ],
        faq: [
            { title: 'Qual o prazo de entrega?', text: 'De 2 a 7 dias úteis para todo o Brasil, com código de rastreio.' },
            { title: 'Funciona com iPhone e Android?', text: 'Sim, conecta via Bluetooth 5.3 com qualquer celular, tablet ou computador.' },
            { title: 'Como funciona a garantia?', text: '12 meses de garantia contra defeitos de fabricação e 30 dias para devolução.' },
        ],
        guarantee: 'Garantia incondicional de 30 dias: se não amar, devolvemos 100% do seu dinheiro.',
        whatsapp: '', email: 'vendas@pulse.com.br', instagram: '', address: '',
    },
    render(d) {
        const img = url(d.productImage);
        const link = url(d.ctaLink);
        const deadline = /^\d{4}-\d{2}-\d{2}$/.test(String(d.deadline ?? '')) ? d.deadline : '';
        const buy = (cls = '') => (link
            ? `<a class="btn big ${cls}" href="${link}" target="_blank" rel="noopener">${esc(d.ctaText || 'Comprar')}</a>`
            : `<button class="btn big ${cls}" data-buy>${esc(d.ctaText || 'Comprar')}</button>`);
        return page(d, {
            title: `${d.brand} — ${String(d.headline ?? '').split(':')[0]}`,
            font: 'Outfit:wght@400;500;700;800',
            fontCss: 'Outfit,system-ui,sans-serif',
            vars: '--bg:#04110c;--fg:#eafff6;--line:rgba(234,255,246,.12);--navbg:rgba(4,17,12,.75);--on-a:#04110c;--inbg:rgba(255,255,255,.04)',
            css: `
.hero{padding:70px 0 90px}
.hero .wrap{display:grid;grid-template-columns:1.1fr 1fr;gap:50px;align-items:center}
.badge{display:inline-block;padding:6px 14px;border-radius:999px;background:color-mix(in srgb,var(--a) 18%,transparent);color:var(--a);font-weight:600;font-size:14px}
.hero h1{font-size:clamp(38px,5.6vw,68px);line-height:1.03;letter-spacing:-.03em;font-weight:800;margin:18px 0}
.hero p{opacity:.75;font-size:18px;max-width:520px}
.prices{display:flex;align-items:baseline;gap:14px;margin:28px 0 6px;flex-wrap:wrap}
.prices s{opacity:.5;font-size:20px}.prices strong{font-size:48px;letter-spacing:-.03em;color:var(--a)}
.inst{opacity:.7;margin-bottom:26px}
.btn.big{height:60px;padding:0 40px;font-size:18px;animation:glow 2.4s ease-in-out infinite}
@keyframes glow{50%{box-shadow:0 0 0 10px color-mix(in srgb,var(--a) 15%,transparent)}}
.stage{position:relative;aspect-ratio:1;display:grid;place-items:center}
.stage::before,.stage::after{content:"";position:absolute;inset:8%;border-radius:50%;border:2px solid var(--a);opacity:.4;animation:ping 3s ease-out infinite}
.stage::after{animation-delay:1.5s}
@keyframes ping{0%{transform:scale(.7);opacity:.6}100%{transform:scale(1.15);opacity:0}}
.orb{width:78%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--a) 70%,#fff),var(--a) 30%,var(--b) 75%);display:grid;place-items:center;font-size:clamp(90px,15vw,170px);box-shadow:0 40px 100px -20px var(--a);overflow:hidden}
.orb img{width:100%;height:100%;object-fit:cover}
.timer{display:flex;gap:10px;margin-top:18px}
.timer div{min-width:66px;padding:10px 8px;border-radius:12px;border:1px solid var(--line);text-align:center;background:rgba(255,255,255,.04)}
.timer b{display:block;font-size:24px}.timer small{font-size:11px;opacity:.6;text-transform:uppercase;letter-spacing:.08em}
.ended{color:#ff8a8a;margin-top:14px}
.bens{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:40px}
.ben{padding:30px;border-radius:20px;border:1px solid var(--line);background:rgba(255,255,255,.03)}
.ben span{font-size:34px}.ben h3{margin:12px 0 6px;font-size:20px}.ben p{opacity:.65}
.tests{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:40px}
.test{padding:28px;border-radius:20px;background:color-mix(in srgb,var(--a) 7%,transparent);border:1px solid var(--line)}
.test .stars{color:#ffd166;letter-spacing:2px}.test p{margin:12px 0 16px;font-size:17px}.test strong{opacity:.8;font-size:14px}
.faq{max-width:760px;margin:40px auto 0}
.faq details{border-bottom:1px solid var(--line);padding:20px 0}
.faq summary{cursor:pointer;font-size:19px;font-weight:500;list-style:none;display:flex;justify-content:space-between;gap:20px}
.faq summary::after{content:"+";color:var(--a);font-size:24px;line-height:1;transition:transform .3s}
.faq details[open] summary::after{transform:rotate(45deg)}
.faq details p{opacity:.7;margin-top:10px}
.final{text-align:center;padding:70px 26px;border-radius:28px;border:1px solid var(--a);background:radial-gradient(60% 100% at 50% 0%,color-mix(in srgb,var(--a) 25%,transparent),transparent)}
.guar{margin-top:18px;opacity:.75;font-size:15px}
.center{text-align:center}
@media(max-width:820px){.hero .wrap,.bens,.tests{grid-template-columns:1fr}.stage{max-width:340px;margin:0 auto;order:-1}}`,
            body: `
${navBar(d, [['beneficios', 'Benefícios'], ['depoimentos', 'Depoimentos'], ['faq', 'Dúvidas']])}
<header class="hero" id="top"><div class="wrap">
  <div>
    ${d.badge ? `<span class="badge rv">${esc(d.badge)}</span>` : ''}
    <h1 class="rv">${txt(d.headline)}</h1>
    <p class="rv">${txt(d.subtitle)}</p>
    <div class="prices rv">${num(d.oldPrice) ? `<s>${money(d.oldPrice)}</s>` : ''}<strong>${money(d.price)}</strong></div>
    ${d.installments ? `<p class="inst rv">${esc(d.installments)}</p>` : ''}
    <div class="rv">${buy()}</div>
    ${deadline ? `<div class="rv" data-deadline="${esc(deadline)}"><div class="timer"><div><b data-t="d">0</b><small>dias</small></div><div><b data-t="h">0</b><small>horas</small></div><div><b data-t="m">0</b><small>min</small></div><div><b data-t="s">0</b><small>seg</small></div></div></div>` : ''}
  </div>
  <div class="stage rv"><div class="orb">${img ? `<img src="${img}" alt="">` : esc(d.productEmoji || '📦')}</div></div>
</div></header>
<section id="beneficios"><div class="wrap center">
  <h2 class="h-sec rv">Por que você vai amar</h2>
  <div class="bens" style="text-align:left">${list(d.benefits).map((b, i) => `<div class="ben rv" style="transition-delay:${i * 0.07}s"><span>${esc(b.icon || '✦')}</span><h3>${esc(b.title)}</h3><p>${txt(b.text)}</p></div>`).join('')}</div>
</div></section>
<section id="depoimentos"><div class="wrap center">
  <h2 class="h-sec rv">Quem comprou, recomenda</h2>
  <div class="tests" style="text-align:left">${list(d.testimonials).map((t) => `<figure class="test rv"><div class="stars">★★★★★</div><p>“${txt(t.text)}”</p><strong>${esc(t.title)}</strong></figure>`).join('')}</div>
</div></section>
<section id="faq"><div class="wrap">
  <h2 class="h-sec center rv">Perguntas frequentes</h2>
  <div class="faq">${list(d.faq).map((f, i) => `<details class="rv"${i === 0 ? ' open' : ''}><summary>${esc(f.title)}</summary><p>${txt(f.text)}</p></details>`).join('')}</div>
</div></section>
<section><div class="wrap"><div class="final rv">
  <h2 class="h-sec">Garanta o seu por ${money(d.price)}</h2>${buy()}
  ${d.guarantee ? `<p class="guar">🛡️ ${txt(d.guarantee)}</p>` : ''}
</div></div></section>
${footer(d)}`,
            js: `
(function(){
  document.querySelectorAll('[data-buy]').forEach(function(b){
    b.onclick = function(){ adtSend('Quero comprar — ' + document.title, 'Produto: ' + document.title + '\\nPreço: ${money(d.price)}'); };
  });
  var box = document.querySelector('[data-deadline]');
  if (!box) return;
  var end = new Date(box.dataset.deadline + 'T23:59:59').getTime();
  function tick(){
    var s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    var v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    Object.keys(v).forEach(function(k){ box.querySelector('[data-t="' + k + '"]').textContent = String(v[k]).padStart(2, '0'); });
    if (!s) { box.innerHTML = '<p class="ended">Oferta encerrada.</p>'; clearInterval(iv); }
  }
  var iv = setInterval(tick, 1000); tick();
})();`,
        });
    },
};

/* --------------------------------------------------------- */
export const TEMPLATES = { neon, aurora, brasa, orbit, papel, pulse };

export function renderSite(key, data) {
    const t = TEMPLATES[key] || neon;
    return t.render({ ...t.defaults, ...(data || {}) });
}
