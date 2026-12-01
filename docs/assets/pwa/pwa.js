// Progressive Web App: Sprachauswahl, Installation, Offline-Inhalte und Updates.
//
// Ablauf im Browser: Beim ersten Besuch wählt man die Sprache, danach wird die App
// in genau dieser Sprache zur Installation angeboten (eigenes Manifest je Sprache).
// In der installierten App ist die Sprache fest; alle Inhalte der Sprache werden
// offline gespeichert, neue Versionen werden mit "Aktualisieren" übernommen.
(function () {
    'use strict';

    const SCRIPT = document.currentScript;
    const BASE = new URL('../../', SCRIPT.src).pathname; // assets/pwa/pwa.js → Wurzel der Seite
    const LANGUAGES = { de: 'Deutsch', uk: 'Українська', ru: 'Русский' };
    const APP_LANG_KEY = 'mtaAppLang';
    const QUIZ_LANG_KEY = 'quizLang'; // gemeinsam mit Quiz, Lernkarten und Löschmittel-Matrix
    const SHOW_INSTALL_KEY = 'mtaShowInstall';
    const UPDATE_INTERVAL = 60 * 60 * 1000;

    const TEXTS = {
        de: {
            chooseTitle: 'Sprache wählen',
            chooseText: 'In welcher Sprache möchtest du lernen? Die App wird anschließend in dieser Sprache installiert.',
            installTitle: 'Als App installieren',
            installText: 'Alle Lerninhalte und das Prüfungs-Quiz auf Deutsch, direkt vom Startbildschirm und auch ohne Internet.',
            installNow: 'Jetzt installieren',
            iosSteps: ['Tippe unten in Safari auf „Teilen“', 'Wähle „Zum Home-Bildschirm“', 'Tippe auf „Hinzufügen“'],
            otherSteps: ['Öffne das Menü deines Browsers (⋮)', 'Wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“'],
            later: 'Später',
            changeLang: 'Andere Sprache',
            appButton: 'App installieren',
            infoButton: 'App-Info',
            infoTitle: 'MTA Lernplattform',
            infoVersion: 'Version',
            infoLang: 'Sprache',
            infoOffline: 'Offline verfügbar',
            infoOfflineYes: 'ja',
            infoOfflineNo: 'wird geladen …',
            infoOtherLang: 'Eine andere Sprache? Öffne die Webseite im Browser und installiere die App dort in der gewünschten Sprache.',
            checkUpdate: 'Nach Updates suchen',
            checking: 'Suche nach Updates …',
            upToDate: 'Die App ist auf dem neuesten Stand.',
            updateOffline: 'Keine Verbindung – Update-Suche nicht möglich.',
            updateAvailable: 'Eine neue Version ist verfügbar.',
            updateNow: 'Aktualisieren',
            close: 'Schließen',
            installing: 'Die App wird installiert.',
            precacheProgress: p => `Inhalte für offline werden geladen … ${p} %`,
            precacheDone: 'Alle Inhalte sind jetzt offline verfügbar.',
            precacheFailed: 'Nicht alle Inhalte konnten gespeichert werden. Neuer Versuch beim nächsten Start.',
        },
        uk: {
            chooseTitle: 'Оберіть мову',
            chooseText: 'Якою мовою ти хочеш навчатися? Після цього застосунок буде встановлено цією мовою.',
            installTitle: 'Встановити як застосунок',
            installText: 'Усі навчальні матеріали та тест українською (з німецьким оригіналом), прямо з головного екрана і навіть без інтернету.',
            installNow: 'Встановити зараз',
            iosSteps: ['Натисни внизу в Safari «Поділитися»', 'Обери «На початковий екран»', 'Натисни «Додати»'],
            otherSteps: ['Відкрий меню браузера (⋮)', 'Обери «Встановити застосунок» або «Додати на головний екран»'],
            later: 'Пізніше',
            changeLang: 'Інша мова',
            appButton: 'Встановити застосунок',
            infoButton: 'Про застосунок',
            infoTitle: 'MTA – навчання',
            infoVersion: 'Версія',
            infoLang: 'Мова',
            infoOffline: 'Доступно офлайн',
            infoOfflineYes: 'так',
            infoOfflineNo: 'завантажується …',
            infoOtherLang: 'Потрібна інша мова? Відкрий сайт у браузері та встанови там застосунок потрібною мовою.',
            checkUpdate: 'Перевірити оновлення',
            checking: 'Пошук оновлень …',
            upToDate: 'Застосунок має найновішу версію.',
            updateOffline: 'Немає з’єднання – перевірити оновлення неможливо.',
            updateAvailable: 'Доступна нова версія.',
            updateNow: 'Оновити',
            close: 'Закрити',
            installing: 'Застосунок встановлюється.',
            precacheProgress: p => `Матеріали завантажуються для офлайн-доступу … ${p} %`,
            precacheDone: 'Усі матеріали тепер доступні офлайн.',
            precacheFailed: 'Не всі матеріали вдалося зберегти. Нова спроба під час наступного запуску.',
        },
        ru: {
            chooseTitle: 'Выберите язык',
            chooseText: 'На каком языке ты хочешь учиться? После этого приложение будет установлено на этом языке.',
            installTitle: 'Установить как приложение',
            installText: 'Все учебные материалы и тест на русском (с немецким оригиналом), прямо с главного экрана и даже без интернета.',
            installNow: 'Установить сейчас',
            iosSteps: ['Нажми внизу в Safari «Поделиться»', 'Выбери «На экран „Домой“»', 'Нажми «Добавить»'],
            otherSteps: ['Открой меню браузера (⋮)', 'Выбери «Установить приложение» или «Добавить на главный экран»'],
            later: 'Позже',
            changeLang: 'Другой язык',
            appButton: 'Установить приложение',
            infoButton: 'О приложении',
            infoTitle: 'MTA – обучение',
            infoVersion: 'Версия',
            infoLang: 'Язык',
            infoOffline: 'Доступно офлайн',
            infoOfflineYes: 'да',
            infoOfflineNo: 'загружается …',
            infoOtherLang: 'Нужен другой язык? Открой сайт в браузере и установи там приложение на нужном языке.',
            checkUpdate: 'Проверить обновления',
            checking: 'Поиск обновлений …',
            upToDate: 'У приложения самая новая версия.',
            updateOffline: 'Нет соединения – проверить обновления невозможно.',
            updateAvailable: 'Доступна новая версия.',
            updateNow: 'Обновить',
            close: 'Закрыть',
            installing: 'Приложение устанавливается.',
            precacheProgress: p => `Материалы загружаются для офлайн-доступа … ${p} %`,
            precacheDone: 'Все материалы теперь доступны офлайн.',
            precacheFailed: 'Не все материалы удалось сохранить. Новая попытка при следующем запуске.',
        },
    };

    const ICONS = {
        install: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20h14v-2H5zM19 9h-4V3H9v6H5l7 7z"/></svg>',
        info: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 9h-2V7h2m0 10h-2v-6h2m-1-9A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2"/></svg>',
        share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 7.5 6.5l1.4 1.4L11 5.8V15h2V5.8l2.1 2.1 1.4-1.4zM5 10v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V10h-3v2h1v8H7v-8h1v-2z"/></svg>',
    };

    // --- Hilfsfunktionen ---

    const store = {
        get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
        set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* ignorieren */ } },
    };
    const session = {
        get(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } },
        set(key, value) { try { sessionStorage.setItem(key, value); } catch (e) { /* ignorieren */ } },
        remove(key) { try { sessionStorage.removeItem(key); } catch (e) { /* ignorieren */ } },
    };

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isLearningPage = () => !!document.querySelector('meta[name="generator"][content^="mkdocs"]');

    // Sprache einer Lernseite aus dem Pfad (/uk/…, /ru/…, sonst Deutsch)
    function pathLang(pathname) {
        const first = pathname.slice(BASE.length).split('/')[0];
        return first === 'uk' || first === 'ru' ? first : 'de';
    }

    // Gleiche Seite in einer anderen Sprache
    function pathInLang(lang, pathname) {
        const rest = pathname.slice(BASE.length).replace(/^(uk|ru)(\/|$)/, '');
        return BASE + (lang === 'de' ? '' : `${lang}/`) + rest;
    }

    function validLang(lang) { return Object.prototype.hasOwnProperty.call(LANGUAGES, lang) ? lang : null; }

    function escapeHtml(text) {
        return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // --- Sprache der App festlegen (läuft sofort, vor Quiz-Skripten im <head>) ---

    let appLang = validLang(store.get(APP_LANG_KEY));
    if (isStandalone) {
        document.documentElement.classList.add('pwa-standalone');
        if (!appLang) {
            // Erster Start: Startseite bzw. Verknüpfung aus dem Manifest bestimmt die Sprache
            appLang = validLang(new URLSearchParams(location.search).get('lang')) || pathLang(location.pathname);
            store.set(APP_LANG_KEY, appLang);
        }
        store.set(QUIZ_LANG_KEY, appLang);
    }

    function uiLang() {
        if (isStandalone) return appLang;
        if (isLearningPage()) return pathLang(location.pathname);
        return validLang(store.get(QUIZ_LANG_KEY)) || appLang || 'de';
    }
    const t = key => (TEXTS[uiLang()] || TEXTS.de)[key];

    // --- Oberfläche: Dialog und Hinweisleiste ---

    let backdrop = null;

    function closeDialog() {
        if (backdrop) backdrop.remove();
        backdrop = null;
        document.removeEventListener('keydown', onKeydown);
    }

    function onKeydown(event) { if (event.key === 'Escape') closeDialog(); }

    function openDialog(html, lang) {
        closeDialog();
        backdrop = document.createElement('div');
        backdrop.className = 'pwa-backdrop';
        backdrop.innerHTML = `<div class="pwa-sheet" role="dialog" aria-modal="true" lang="${lang}">${html}</div>`;
        backdrop.addEventListener('click', event => { if (event.target === backdrop) closeDialog(); });
        document.addEventListener('keydown', onKeydown);
        document.body.appendChild(backdrop);
        const first = backdrop.querySelector('button');
        if (first) first.focus({ preventScroll: true });
        return backdrop.querySelector('.pwa-sheet');
    }

    let toastEl = null;
    let toastTimer = null;

    function showToast(text, { action, onAction, duration } = {}) {
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.className = 'pwa-toast';
            toastEl.setAttribute('role', 'status');
            document.body.appendChild(toastEl);
        }
        clearTimeout(toastTimer);
        toastEl.innerHTML = `<span>${escapeHtml(text)}</span>`
            + (action ? `<button type="button">${escapeHtml(action)}</button>` : '');
        if (action) toastEl.querySelector('button').addEventListener('click', onAction);
        toastEl.classList.add('visible');
        if (duration) toastTimer = setTimeout(hideToast, duration);
    }

    function hideToast() { if (toastEl) toastEl.classList.remove('visible'); }

    // --- Schritt 1: Sprachauswahl ---

    function showLanguageChooser() {
        const current = pathLang(location.pathname);
        const titles = Object.keys(LANGUAGES).map(lang => `<span lang="${lang}">${TEXTS[lang].chooseTitle}</span>`).join(' · ');
        const buttons = Object.entries(LANGUAGES).map(([lang, name]) => `
            <button type="button" class="pwa-lang${lang === current ? ' current' : ''}" data-lang="${lang}" lang="${lang}">
                <strong>${name}</strong><small>${TEXTS[lang].chooseText}</small>
            </button>`).join('');
        const sheet = openDialog(`
            <div class="pwa-sheet-head">
                <img src="${BASE}assets/pwa/icons/icon-192.png" alt="" width="48" height="48">
                <h2>${titles}</h2>
            </div>
            <div class="pwa-langs">${buttons}</div>`, current);
        sheet.querySelectorAll('.pwa-lang').forEach(btn => btn.addEventListener('click', () => chooseLanguage(btn.dataset.lang)));
        // Schließen ohne Auswahl: aktuelle Seitensprache übernehmen, nicht erneut fragen
        backdrop.addEventListener('click', event => {
            if (event.target === backdrop && !store.get(APP_LANG_KEY)) store.set(APP_LANG_KEY, current);
        });
    }

    function chooseLanguage(lang) {
        appLang = lang;
        store.set(APP_LANG_KEY, lang);
        store.set(QUIZ_LANG_KEY, lang);
        if (lang !== pathLang(location.pathname)) {
            // Zur gleichen Seite in der gewählten Sprache; dort gilt deren Manifest
            session.set(SHOW_INSTALL_KEY, '1');
            location.href = pathInLang(lang, location.pathname) + location.hash;
        } else {
            showInstallDialog();
        }
    }

    // --- Schritt 2: Installation ---

    let installPrompt = null;

    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
        const sheet = backdrop && backdrop.querySelector('.pwa-install');
        if (sheet) showInstallDialog(); // Dialog ist offen: Knopf "Jetzt installieren" nachrüsten
    });

    window.addEventListener('appinstalled', () => {
        installPrompt = null;
        closeDialog();
        showToast(t('installing'), { duration: 4000 });
    });

    function steps(list) {
        return `<ol class="pwa-steps">${list.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>`;
    }

    function showInstallDialog() {
        const lang = pathLang(location.pathname);
        const T = TEXTS[lang];
        let body;
        if (installPrompt) {
            body = `<button type="button" class="pwa-primary" data-action="install">${ICONS.install}${T.installNow}</button>`;
        } else if (isIos) {
            const iosSteps = T.iosSteps.map((step, i) => (i === 0 ? `${escapeHtml(step)} <span class="pwa-share">${ICONS.share}</span>` : escapeHtml(step)));
            body = `<ol class="pwa-steps">${iosSteps.map(step => `<li>${step}</li>`).join('')}</ol>`;
        } else {
            body = steps(T.otherSteps);
        }
        const sheet = openDialog(`
            <div class="pwa-install">
                <div class="pwa-sheet-head">
                    <img src="${BASE}assets/pwa/icons/icon-192.png" alt="" width="48" height="48">
                    <h2>${T.installTitle}</h2>
                </div>
                <p>${T.installText}</p>
                ${body}
                <div class="pwa-actions">
                    <button type="button" class="pwa-link" data-action="lang">${T.changeLang}</button>
                    <button type="button" class="pwa-secondary" data-action="close">${T.later}</button>
                </div>
            </div>`, lang);
        sheet.querySelector('[data-action="close"]').addEventListener('click', closeDialog);
        sheet.querySelector('[data-action="lang"]').addEventListener('click', showLanguageChooser);
        const installBtn = sheet.querySelector('[data-action="install"]');
        if (installBtn) {
            installBtn.addEventListener('click', async () => {
                const prompt = installPrompt;
                installPrompt = null;
                prompt.prompt();
                const choice = await prompt.userChoice;
                if (choice.outcome === 'accepted') closeDialog();
                else showInstallDialog();
            });
        }
    }

    // --- Installierte App: Info und Update-Suche ---

    let registration = null;
    let offlineReady = false;

    function swVersion() {
        return new Promise(resolve => {
            const worker = navigator.serviceWorker && navigator.serviceWorker.controller;
            if (!worker) return resolve('–');
            const channel = new MessageChannel();
            channel.port1.onmessage = event => resolve(event.data.version);
            worker.postMessage({ type: 'get-version' }, [channel.port2]);
            setTimeout(() => resolve('–'), 2000);
        });
    }

    async function showInfoDialog() {
        const version = await swVersion();
        const sheet = openDialog(`
            <div class="pwa-sheet-head">
                <img src="${BASE}assets/pwa/icons/icon-192.png" alt="" width="48" height="48">
                <h2>${t('infoTitle')}</h2>
            </div>
            <dl class="pwa-info">
                <dt>${t('infoLang')}</dt><dd>${LANGUAGES[appLang]}</dd>
                <dt>${t('infoVersion')}</dt><dd><code>${escapeHtml(version)}</code></dd>
                <dt>${t('infoOffline')}</dt><dd>${offlineReady ? t('infoOfflineYes') : t('infoOfflineNo')}</dd>
            </dl>
            <p class="pwa-hint">${t('infoOtherLang')}</p>
            <div class="pwa-actions">
                <button type="button" class="pwa-secondary" data-action="close">${t('close')}</button>
                <button type="button" class="pwa-primary" data-action="update">${t('checkUpdate')}</button>
            </div>`, uiLang());
        sheet.querySelector('[data-action="close"]').addEventListener('click', closeDialog);
        sheet.querySelector('[data-action="update"]').addEventListener('click', () => { closeDialog(); checkForUpdate(true); });
    }

    // --- Knopf im Kopf der Lernseiten ---

    function addHeaderButton() {
        const search = document.querySelector('.md-header__inner label[for="__search"]');
        if (!search) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'md-header__button md-icon pwa-header-button';
        const label = isStandalone ? t('infoButton') : t('appButton');
        button.title = label;
        button.setAttribute('aria-label', label);
        button.innerHTML = isStandalone ? ICONS.info : ICONS.install;
        button.addEventListener('click', () => {
            if (isStandalone) showInfoDialog();
            else if (store.get(APP_LANG_KEY)) showInstallDialog();
            else showLanguageChooser();
        });
        search.parentNode.insertBefore(button, search);
    }

    // --- Service Worker: Offline-Inhalte und Updates ---

    let reloading = false;
    let updateRequested = false;

    function offerUpdate(worker) {
        showToast(t('updateAvailable'), {
            action: t('updateNow'),
            onAction: () => {
                updateRequested = true;
                worker.postMessage({ type: 'skip-waiting' });
            },
        });
    }

    function watchForUpdates(reg) {
        if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
            const worker = reg.installing;
            if (!worker) return;
            worker.addEventListener('statechange', () => {
                // Nur Updates melden, nicht die allererste Installation
                if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
            });
        });
    }

    let lastCheck = 0;

    async function checkForUpdate(manual) {
        if (!registration) return;
        lastCheck = Date.now();
        if (manual) showToast(t('checking'));
        try {
            await registration.update();
        } catch (e) {
            if (manual) showToast(t('updateOffline'), { duration: 4000 });
            return;
        }
        if (!manual) return;
        if (registration.waiting) {
            offerUpdate(registration.waiting);
        } else if (registration.installing) {
            // Neue Version wird geladen; Hinweis folgt über "updatefound"
        } else {
            showToast(t('upToDate'), { duration: 3000 });
        }
    }

    function onWorkerMessage(event) {
        const data = event.data || {};
        if (data.type === 'precache-progress' && data.total) {
            showToast(t('precacheProgress')(Math.round((data.done / data.total) * 100)));
        } else if (data.type === 'precache-done') {
            offlineReady = !data.failed;
            showToast(t(data.failed ? 'precacheFailed' : 'precacheDone'), { duration: 4000 });
        }
    }

    async function requestOfflineContent() {
        const reg = await navigator.serviceWorker.ready;
        if (reg.active) reg.active.postMessage({ type: 'precache', lang: appLang });
        offlineReady = true; // wird bei laufendem Download durch Fortschrittsmeldungen korrigiert
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    }

    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.addEventListener('message', event => {
            if (event.data && event.data.type === 'precache-progress') offlineReady = false;
            onWorkerMessage(event);
        });
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!updateRequested || reloading) return;
            reloading = true;
            location.reload();
        });
        navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE, updateViaCache: 'none' }).then(reg => {
            registration = reg;
            watchForUpdates(reg);
            if (isStandalone) requestOfflineContent();
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && Date.now() - lastCheck > UPDATE_INTERVAL) checkForUpdate(false);
            });
            lastCheck = Date.now();
        }).catch(() => { /* ohne Service Worker läuft die Seite normal weiter */ });
    }

    // --- Start ---

    function init() {
        const learningPage = isLearningPage();
        if (isStandalone && learningPage && pathLang(location.pathname) !== appLang) {
            // In der App bleibt man in der App-Sprache
            location.replace(pathInLang(appLang, location.pathname) + location.search + location.hash);
            return;
        }
        registerServiceWorker();
        if (!learningPage) return;
        addHeaderButton();
        if (isStandalone) return;
        if (session.get(SHOW_INSTALL_KEY)) {
            session.remove(SHOW_INSTALL_KEY);
            showInstallDialog();
        } else if (!store.get(APP_LANG_KEY)) {
            showLanguageChooser();
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
