/* =========================================================
   ADT — interações (sem dependências)
   ========================================================= */
(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    // ano atual no rodapé
    document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

    // navegação: fundo ao rolar + menu mobile
    const nav = document.getElementById('nav');
    const toggle = document.getElementById('navToggle');
    if (nav) {
        const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }
    if (nav && toggle) {
        const setOpen = (open) => {
            nav.classList.toggle('open', open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
        };
        toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
        nav.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    }

    // revelar elementos ao entrar na tela
    const reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reduceMotion) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach((el) => io.observe(el));
    } else {
        reveals.forEach((el) => el.classList.add('in'));
    }

    // cards com inclinação 3D + brilho seguindo o mouse
    if (finePointer && !reduceMotion) {
        document.querySelectorAll('[data-tilt]').forEach((card) => {
            const max = Number(card.dataset.tilt) || 10;
            card.addEventListener('pointermove', (e) => {
                const r = card.getBoundingClientRect();
                const px = (e.clientX - r.left) / r.width;
                const py = (e.clientY - r.top) / r.height;
                card.classList.add('tilting');
                card.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
                card.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`);
                card.style.setProperty('--mx', `${px * 100}%`);
                card.style.setProperty('--my', `${py * 100}%`);
            });
            card.addEventListener('pointerleave', () => {
                card.classList.remove('tilting');
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
            });
        });
    }

    // hero: a cena (mão + átomo) inclina conforme o mouse
    const heroInner = document.getElementById('heroVisualInner');
    if (heroInner && finePointer && !reduceMotion) {
        window.addEventListener('pointermove', (e) => {
            const x = e.clientX / window.innerWidth - 0.5;
            const y = e.clientY / window.innerHeight - 0.5;
            heroInner.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 12}deg)`;
        }, { passive: true });
    }

    // celular 3D gira conforme a rolagem
    const phone = document.getElementById('phone');
    if (phone && !reduceMotion) {
        const glare = phone.querySelector('.glare');
        let ticking = false;
        const update = () => {
            ticking = false;
            const r = phone.getBoundingClientRect();
            // -1 (abaixo da tela) → 0 (centro) → 1 (acima)
            const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - window.innerHeight / 2) / (window.innerHeight / 2)));
            phone.style.setProperty('--phone-ry', `${-28 + (1 - Math.abs(p)) * 18 + p * 22}deg`);
            phone.style.setProperty('--phone-rx', `${8 + p * 10}deg`);
            if (glare) glare.style.setProperty('--glare', `${50 + p * 50}%`);
        };
        window.addEventListener('scroll', () => {
            if (!ticking) { ticking = true; requestAnimationFrame(update); }
        }, { passive: true });
        update();
    }

    // mensagens de retorno do PHP (?erro=... / ?sucesso=...)
    const alertBox = document.getElementById('formAlert');
    if (alertBox) {
        const params = new URLSearchParams(location.search);
        const messages = {
            credenciais: 'Usuário ou senha incorretos.',
            existe: 'Esse nome de usuário já está em uso.',
            usuario: 'Use de 3 a 32 caracteres: letras, números, ponto, hífen ou _.',
            senha: 'A senha precisa ter pelo menos 6 caracteres.',
            servidor: 'Não foi possível conectar ao servidor. Tente novamente.',
            registrado: 'Conta criada com sucesso! Faça login para continuar.',
            saiu: 'Você saiu da sua conta.',
        };
        const key = params.get('erro') || params.get('sucesso');
        if (key && messages[key]) {
            alertBox.textContent = messages[key];
            alertBox.className = `form-alert ${params.get('erro') ? 'is-error' : 'is-success'}`;
            alertBox.hidden = false;
        }
    }

    // Versão estática (GitHub Pages): lá não existe PHP nem banco de dados,
    // então login e cadastro mostram um aviso em vez de enviar o formulário.
    // Rodando no XAMPP, nada muda.
    if (alertBox && location.hostname.endsWith('github.io')) {
        document.querySelectorAll('form[action$=".php"]').forEach((form) => {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                alertBox.innerHTML = 'Esta é a versão de demonstração (GitHub Pages), que não tem servidor PHP. '
                    + 'Login e cadastro funcionam rodando o projeto no XAMPP. '
                    + 'Você já pode testar os <a href="layouts.html" style="color:inherit;text-decoration:underline">modelos e o editor</a> sem conta.';
                alertBox.className = 'form-alert is-success';
                alertBox.hidden = false;
            });
        });
    }

    // mostrar/ocultar senha
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const input = btn.parentElement.querySelector('input');
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            btn.innerHTML = show ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
            btn.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
        });
    });
})();
