/* =========================================================
   ADT — cenas 3D (Three.js)
   #bg3d   → fundo: campo de partículas, onda de pontos e sólidos em wireframe
   #atom3d → átomo interativo sobre a mão robótica do hero
   ========================================================= */
import * as THREE from 'three';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = () => window.innerWidth < 760;
const CYAN = new THREE.Color('#8ef0ff');
const TEAL = new THREE.Color('#6ac3cf');
const VIOLET = new THREE.Color('#8b5cf6');
const PINK = new THREE.Color('#d38cff');

// mouse normalizado (-1..1), suavizado em cada cena
const pointer = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

function webglAvailable() {
    try {
        const c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch { return false; }
}

// textura de "brilho" circular gerada em canvas (substitui bloom)
function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(142,240,255,0.35)') {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.25, mid);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// laço de animação que pausa quando a aba/elemento não está visível
function loop(canvas, tick) {
    let visible = true;
    let raf = 0;
    const clock = new THREE.Clock();
    const frame = () => {
        raf = 0;
        if (!visible || document.hidden) return;
        tick(clock.getElapsedTime());
        raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };

    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); }).observe(canvas);
    document.addEventListener('visibilitychange', start);

    if (reduceMotion) { tick(2); return; } // quadro único, estático
    start();
}

/* ---------------------------------------------------------
   FUNDO
   --------------------------------------------------------- */
function initBackground(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07080f, 0.018);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
    camera.position.set(0, 0, 30);

    const dot = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.4)');

    // 1) Campo de estrelas/partículas
    const STARS = isSmall() ? 900 : 2000;
    const starPos = new Float32Array(STARS * 3);
    const starCol = new Float32Array(STARS * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < STARS; i++) {
        const r = 25 + Math.random() * 90;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        starPos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph) - 20], i * 3);
        tmp.copy(TEAL).lerp(Math.random() > 0.5 ? VIOLET : PINK, Math.random());
        starCol.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
        size: 0.55, map: dot, vertexColors: true, transparent: true, opacity: 0.85,
        depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    scene.add(stars);

    // 2) Onda de pontos (piso em perspectiva)
    const COLS = isSmall() ? 60 : 110;
    const ROWS = isSmall() ? 40 : 70;
    const SP = 1.1;
    const wavePos = new Float32Array(COLS * ROWS * 3);
    const waveCol = new Float32Array(COLS * ROWS * 3);
    for (let z = 0; z < ROWS; z++) {
        for (let x = 0; x < COLS; x++) {
            const i = (z * COLS + x) * 3;
            wavePos[i] = (x - COLS / 2) * SP;
            wavePos[i + 2] = (z - ROWS / 2) * SP;
            tmp.copy(TEAL).lerp(VIOLET, x / COLS);
            waveCol.set([tmp.r, tmp.g, tmp.b], i);
        }
    }
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
    waveGeo.setAttribute('color', new THREE.BufferAttribute(waveCol, 3));
    const wave = new THREE.Points(waveGeo, new THREE.PointsMaterial({
        size: 0.28, map: dot, vertexColors: true, transparent: true, opacity: 0.9,
        depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    wave.position.set(0, -14, -10);
    scene.add(wave);

    // 3) Sólidos flutuantes em wireframe
    const solids = new THREE.Group();
    const shapes = [
        new THREE.IcosahedronGeometry(3.2, 0),
        new THREE.OctahedronGeometry(2.4, 0),
        new THREE.TorusKnotGeometry(1.8, 0.5, 80, 10),
        new THREE.DodecahedronGeometry(2.2, 0),
        new THREE.TetrahedronGeometry(2.2, 0),
        new THREE.TorusGeometry(2.2, 0.6, 10, 30),
    ];
    const spots = [[-26, 10, -18], [24, 12, -26], [-20, -6, -30], [30, -4, -14], [-8, 18, -40], [12, -10, -36]];
    shapes.forEach((geo, k) => {
        const mat = new THREE.LineBasicMaterial({
            color: k % 2 ? VIOLET : TEAL, transparent: true, opacity: 0.28,
            blending: THREE.AdditiveBlending, depthWrite: false,
        });
        const m = new THREE.LineSegments(new THREE.WireframeGeometry(geo), mat);
        m.position.set(...spots[k]);
        m.userData = { base: m.position.clone(), speed: 0.1 + Math.random() * 0.25, phase: Math.random() * 10 };
        solids.add(m);
    });
    scene.add(solids);

    function resize() {
        const w = window.innerWidth, h = window.innerHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    const look = new THREE.Vector3();
    const sm = { x: 0, y: 0, scroll: 0 };

    loop(canvas, (t) => {
        // suavização do mouse e da rolagem
        sm.x += (pointer.x - sm.x) * 0.04;
        sm.y += (pointer.y - sm.y) * 0.04;
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        sm.scroll += (window.scrollY / docH - sm.scroll) * 0.06;

        stars.rotation.y = t * 0.012 + sm.scroll * 1.2;
        stars.rotation.x = sm.scroll * 0.4;

        // ondas somadas → superfície orgânica
        const p = waveGeo.attributes.position.array;
        for (let i = 0; i < p.length; i += 3) {
            const x = p[i], z = p[i + 2];
            p[i + 1] = Math.sin(x * 0.18 + t * 0.9) * 1.3 + Math.cos(z * 0.22 + t * 0.7) * 1.1 + Math.sin((x + z) * 0.08 + t * 0.4) * 1.6;
        }
        waveGeo.attributes.position.needsUpdate = true;
        wave.position.y = -14 + sm.scroll * 6;
        wave.rotation.y = sm.scroll * 0.6;

        solids.children.forEach((m) => {
            const u = m.userData;
            m.rotation.x = t * u.speed;
            m.rotation.y = t * u.speed * 1.3;
            m.position.y = u.base.y + Math.sin(t * 0.5 + u.phase) * 1.5 - sm.scroll * 25 * (u.speed + 0.3);
        });

        camera.position.x = sm.x * 3;
        camera.position.y = -sm.y * 2;
        camera.lookAt(look);
        renderer.render(scene, camera);
    });
}

/* ---------------------------------------------------------
   ÁTOMO DO HERO
   --------------------------------------------------------- */
function initAtom(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 14);

    const atom = new THREE.Group();
    scene.add(atom);

    const coreGlowTex = glowTexture('rgba(255,255,255,1)', 'rgba(142,240,255,0.55)');
    const violetGlowTex = glowTexture('rgba(255,255,255,1)', 'rgba(170,120,255,0.5)');

    // núcleo: esfera brilhante + halo + casca icosaédrica
    const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 32, 32),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    atom.add(core);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: coreGlowTex, color: CYAN, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    halo.scale.setScalar(5);
    atom.add(halo);

    const shell = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.25, 1)),
        new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }),
    );
    atom.add(shell);

    const shell2 = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.OctahedronGeometry(1.7, 0)),
        new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending }),
    );
    atom.add(shell2);

    // órbitas + elétrons com rastro
    const orbits = [];
    const RADII = [3.6, 4.2, 4.8];
    const TILTS = [[1.15, 0, 0.2], [0.3, 0.9, -0.5], [-0.6, -0.7, 1.1]];
    RADII.forEach((r, k) => {
        const pivot = new THREE.Group();
        pivot.rotation.set(...TILTS[k]);
        atom.add(pivot);

        const color = k === 1 ? VIOLET : CYAN;
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(r, 0.015, 8, 160),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending }),
        );
        pivot.add(ring);

        const electron = new THREE.Group();
        electron.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })));
        const eg = new THREE.Sprite(new THREE.SpriteMaterial({
            map: k === 1 ? violetGlowTex : coreGlowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        eg.scale.setScalar(1.3);
        electron.add(eg);
        pivot.add(electron);

        // rastro: pontos que seguem o elétron com opacidade decrescente
        const TRAIL = 40;
        const trailGeo = new THREE.BufferGeometry();
        trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
        const tc = new Float32Array(TRAIL * 3);
        for (let i = 0; i < TRAIL; i++) {
            const f = 1 - i / TRAIL;
            tc.set([color.r * f, color.g * f, color.b * f], i * 3);
        }
        trailGeo.setAttribute('color', new THREE.BufferAttribute(tc, 3));
        const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({
            size: 0.22, map: coreGlowTex, vertexColors: true, transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        pivot.add(trail);

        orbits.push({ r, electron, trailGeo, TRAIL, speed: [1.1, -0.8, 0.65][k], offset: k * 2.1 });
    });

    // poeira ao redor
    const DUST = 220;
    const dPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
        const r = 2 + Math.random() * 4;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        dPos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)], i * 3);
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({
        size: 0.08, map: coreGlowTex, color: CYAN, transparent: true, opacity: 0.7,
        blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    atom.add(dust);

    const ro = new ResizeObserver(() => {
        const { width, height } = canvas.getBoundingClientRect();
        if (!width) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    });
    ro.observe(canvas);

    const sm = { x: 0, y: 0 };
    loop(canvas, (t) => {
        sm.x += (pointer.x - sm.x) * 0.05;
        sm.y += (pointer.y - sm.y) * 0.05;

        atom.rotation.y = t * 0.15 + sm.x * 0.6;
        atom.rotation.x = sm.y * 0.4;
        atom.position.y = Math.sin(t * 0.9) * 0.15;

        shell.rotation.set(t * 0.3, t * 0.4, 0);
        shell2.rotation.set(-t * 0.2, t * 0.25, t * 0.1);
        dust.rotation.y = -t * 0.05;

        const pulse = 1 + Math.sin(t * 2.4) * 0.08;
        core.scale.setScalar(pulse);
        halo.scale.setScalar(5 * pulse);

        orbits.forEach((o) => {
            const a = t * o.speed + o.offset;
            o.electron.position.set(Math.cos(a) * o.r, Math.sin(a) * o.r, 0);
            const arr = o.trailGeo.attributes.position.array;
            for (let i = 0; i < o.TRAIL; i++) {
                const b = a - Math.sign(o.speed) * i * 0.035;
                arr[i * 3] = Math.cos(b) * o.r;
                arr[i * 3 + 1] = Math.sin(b) * o.r;
                arr[i * 3 + 2] = 0;
            }
            o.trailGeo.attributes.position.needsUpdate = true;
        });

        renderer.render(scene, camera);
    });
}

/* --------------------------------------------------------- */
if (webglAvailable()) {
    const bg = document.getElementById('bg3d');
    const atom = document.getElementById('atom3d');
    if (bg) initBackground(bg);
    if (atom) initAtom(atom);
} else {
    document.documentElement.classList.add('no-webgl');
}
