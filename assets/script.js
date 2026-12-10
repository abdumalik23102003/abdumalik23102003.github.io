/* ============================================================
   Portfolio interactions — vanilla JS, no dependencies.
   ============================================================ */
(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function store(key, value) {
        try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
    }

    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    /* ---------- Theme ---------- */
    document.getElementById('theme-btn').addEventListener('click', function () {
        var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = next;
        store('theme', next);
    });

    /* ---------- Language (UZ default, EN from data-en / data-en-html) ---------- */
    var langBtn = document.getElementById('lang-btn');
    var roles = {
        uz: ['Laravel backend', 'Telegram botlar', "Telegram Mini App'lar", 'Filament admin panellar', 'Gemini AI funksiyalar', 'REST API'],
        en: ['Laravel backends', 'Telegram bots', 'Telegram Mini Apps', 'Filament admin panels', 'Gemini AI features', 'REST APIs']
    };
    var lang = read('lang') === 'en' ? 'en' : 'uz';

    function applyLang(next) {
        document.querySelectorAll('[data-en]').forEach(function (el) {
            if (el.dataset.uz === undefined) el.dataset.uz = el.textContent;
            el.textContent = next === 'en' ? el.dataset.en : el.dataset.uz;
        });
        document.querySelectorAll('[data-en-html]').forEach(function (el) {
            if (el.dataset.uzHtml === undefined) el.dataset.uzHtml = el.innerHTML;
            el.innerHTML = next === 'en' ? el.dataset.enHtml : el.dataset.uzHtml;
        });
        root.lang = next;
        langBtn.textContent = next === 'en' ? 'UZ' : 'EN';
        lang = next;
        typer.restart();
    }

    langBtn.addEventListener('click', function () {
        var next = lang === 'en' ? 'uz' : 'en';
        applyLang(next);
        store('lang', next);
    });

    /* ---------- Typing effect ---------- */
    var typed = document.getElementById('typed');
    var typer = (function () {
        var timer = null;
        var word = 0;
        var chars = 0;
        var deleting = false;

        function tick() {
            var list = roles[lang];
            var text = list[word % list.length];

            if (reduceMotion) {
                typed.textContent = list[0];
                return;
            }

            chars += deleting ? -1 : 1;
            typed.textContent = text.slice(0, chars);

            var delay = deleting ? 35 : 75;
            if (!deleting && chars === text.length) {
                deleting = true;
                delay = 1600;
            } else if (deleting && chars === 0) {
                deleting = false;
                word++;
                delay = 300;
            }
            timer = setTimeout(tick, delay);
        }

        return {
            restart: function () {
                clearTimeout(timer);
                word = 0;
                chars = 0;
                deleting = false;
                typed.textContent = '';
                tick();
            }
        };
    })();

    if (lang === 'en') {
        applyLang('en');
    } else {
        typer.restart();
    }

    /* ---------- Reveal on scroll + counters ---------- */
    function countUp(el) {
        var target = parseInt(el.dataset.count, 10);
        if (reduceMotion) {
            el.textContent = target;
            return;
        }
        var start = null;
        var duration = 1400;
        function step(ts) {
            if (!start) start = ts;
            var p = Math.min((ts - start) / duration, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(target * eased);
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    var revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('in');
                entry.target.querySelectorAll('[data-count]').forEach(countUp);
                io.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach(function (el) { io.observe(el); });
    } else {
        revealEls.forEach(function (el) { el.classList.add('in'); });
        document.querySelectorAll('[data-count]').forEach(countUp);
    }

    /* ---------- Card glow follows the mouse ---------- */
    document.querySelectorAll('.card').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
    });

    /* ---------- Header, progress bar, active nav link ---------- */
    var header = document.getElementById('header');
    var progress = document.getElementById('progress');
    var navLinks = document.querySelectorAll('.nav-links a');
    var sections = Array.prototype.map.call(navLinks, function (a) {
        return document.querySelector(a.getAttribute('href'));
    });

    function onScroll() {
        var y = window.scrollY;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        header.classList.toggle('scrolled', y > 10);
        progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

        var current = -1;
        sections.forEach(function (s, i) {
            if (s && s.getBoundingClientRect().top < window.innerHeight * 0.4) current = i;
        });
        navLinks.forEach(function (a, i) { a.classList.toggle('active', i === current); });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Mobile menu ---------- */
    var menuBtn = document.getElementById('menu-btn');
    var menu = document.getElementById('mobile-menu');

    function setMenu(open) {
        menu.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    }

    menuBtn.addEventListener('click', function () {
        setMenu(!menu.classList.contains('open'));
    });
    menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { setMenu(false); });
    });

    /* ---------- Copy email ---------- */
    var toast = document.getElementById('toast');
    var toastTimer = null;

    function showToast(text) {
        toast.textContent = text;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
    }

    document.getElementById('copy-btn').addEventListener('click', function () {
        var email = this.dataset.email;
        var done = function () {
            showToast(lang === 'en' ? 'Email copied ✓' : 'Email nusxalandi ✓');
        };
        if (navigator.clipboard) {
            navigator.clipboard.writeText(email).then(done, function () { showToast(email); });
        } else {
            showToast(email);
        }
    });

    /* ---------- Seamless marquee: duplicate the items once ---------- */
    var marquee = document.getElementById('marquee');
    Array.prototype.slice.call(marquee.children).forEach(function (item) {
        var clone = item.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        marquee.appendChild(clone);
    });

    document.getElementById('year').textContent = new Date().getFullYear();
})();
