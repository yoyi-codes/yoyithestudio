(() => {
    const normalizePath = pathname => pathname.replace(/\/$/, '').replace(/\.html$/, '').replace(/\/index$/, '');
    const route = pathname => normalizePath(pathname).match(/\/(es|en)(?:\/(art|audiovisual|branding|uxui))?$/);
    const currentRoute = route(window.location.pathname);
    if (!currentRoute) return;

    const [, language, currentPage = 'index'] = currentRoute;
    const colors = new Map([
        ['art', 'var(--yoyi-green, #538F50)'],
        ['audiovisual', 'var(--yoyi-yellow, #F6C445)'],
        ['branding', 'var(--yoyi-pink, #F4939D)'],
        ['uxui', 'var(--yoyi-blue, #7DC3D1)']
    ]);
    const storageKey = 'yoyi-category-transition';
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    const originalBackground = root.style.backgroundColor;
    let arrivalTimeout;
    let fadeTimeout;
    let departure;
    let departureTimeout;
    let navigationTimeout;

    const clearArrival = () => {
        clearTimeout(arrivalTimeout);
        clearTimeout(fadeTimeout);
        if (!root.hasAttribute('data-category-arrival')) return;
        root.removeAttribute('data-category-arrival');
        root.style.removeProperty('--transition-color');
        root.style.backgroundColor = originalBackground;
    };

    const revealArrival = () => {
        if (root.dataset.categoryArrival !== 'covered') return;
        root.dataset.categoryArrival = 'fading';
        fadeTimeout = setTimeout(clearArrival, 380);
    };

    let arrival;
    try {
        const stored = sessionStorage.getItem(storageKey);
        sessionStorage.removeItem(storageKey);
        if (stored) {
            const pending = JSON.parse(stored);
            const target = new URL(pending.href);
            const current = window.location;
            if (target.origin === current.origin && normalizePath(target.pathname) === normalizePath(current.pathname)
                && target.search === current.search && target.hash === current.hash) arrival = pending;
        }
    } catch {
        // The page can render as usual without session storage.
    }

    if (!reducedMotion.matches && arrival
        && colors.has(arrival.category) && Date.now() - arrival.time < 10000) {
        // Apply the same color while the browser is still parsing the head.
        root.dataset.categoryArrival = 'covered';
        root.style.setProperty('--transition-color', colors.get(arrival.category));
        root.style.backgroundColor = 'var(--transition-color)';
        arrivalTimeout = setTimeout(revealArrival, 2500);

        document.addEventListener('DOMContentLoaded', async () => {
            await Promise.race([
                document.fonts?.ready,
                new Promise(resolve => setTimeout(resolve, 160))
            ]);
            // The destination's initial anchor and layout run before the fade.
            requestAnimationFrame(() => requestAnimationFrame(revealArrival));
        }, { once: true });
    }

    const clearDeparture = () => {
        clearTimeout(navigationTimeout);
        clearTimeout(departureTimeout);
        if (!departure) return;
        window.gsap?.killTweensOf(departure);
        departure.remove();
        departure = null;
    };

    window.addEventListener('pageshow', event => {
        if (!event.persisted) return;
        clearArrival();
        clearDeparture();
    });

    document.addEventListener('click', event => {
        const gsap = window.gsap;
        if (!gsap || reducedMotion.matches || event.defaultPrevented || event.button !== 0
            || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        const link = event.target.closest?.('a[href]');
        if (!link || link.origin !== window.location.origin || link.hasAttribute('download')
            || (link.target && link.target.toLowerCase() !== '_self')) return;

        const destinationRoute = route(link.pathname);
        if (destinationRoute?.[1] !== language) return;

        const destinationPage = destinationRoute[2] ?? 'index';
        if ((currentPage === 'index') === (destinationPage === 'index')) return;

        if (departure) {
            event.preventDefault();
            return;
        }

        const category = currentPage === 'index' ? destinationPage : currentPage;
        const destination = link.href;
        try {
            sessionStorage.setItem(storageKey, JSON.stringify({ href: destination, category, time: Date.now() }));
        } catch {
            return;
        }

        event.preventDefault();
        clearArrival();
        const layer = document.createElement('div');
        layer.className = 'page-transition';
        layer.setAttribute('aria-hidden', 'true');
        layer.style.setProperty('--transition-color', colors.get(category));
        document.body.append(layer);
        departure = layer;

        let navigated = false;
        const navigate = () => {
            if (navigated || departure !== layer) return;
            navigated = true;
            clearTimeout(navigationTimeout);
            // Leave the fully covered frame in place as the browser swaps documents.
            departureTimeout = setTimeout(clearDeparture, 2500);
            window.location.assign(destination);
        };

        navigationTimeout = setTimeout(navigate, 320);
        gsap.fromTo(layer, { yPercent: 100 }, {
            yPercent: 0,
            duration: 0.21,
            ease: 'power2.inOut',
            onComplete: () => requestAnimationFrame(navigate)
        });
    });
})();
