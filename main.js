/**
 * Miffle Studios Interactive — Navigation, Page Transitions, Scroll Reveals & Interactive UI
 */
(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Ensure browser back/forward cache (bfcache) never restores a faded-out page
    const resetExitState = () => {
        document.body.classList.remove('is-exiting');
    };
    window.addEventListener('pageshow', resetExitState);

    document.addEventListener('DOMContentLoaded', () => {
        resetExitState();
        initMobileNav();
        initPageExitTransitions();
        initScrollReveals();
        initExpandablePanels();
        initDevlogModal();
    });

    /**
     * Responsive mobile hamburger menu & animated drawer
     */
    function initMobileNav() {
        const toggleBtn = document.querySelector('.nav-toggle');
        const navMenu = document.getElementById('primary-navigation');
        const backdrop = document.querySelector('.nav-backdrop');

        if (!toggleBtn || !navMenu) return;

        const setMenuState = (isOpen) => {
            toggleBtn.setAttribute('aria-expanded', String(isOpen));
            navMenu.classList.toggle('is-open', isOpen);
            if (backdrop) {
                backdrop.classList.toggle('is-open', isOpen);
            }
        };

        toggleBtn.addEventListener('click', () => {
            const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
            setMenuState(!isExpanded);
        });

        if (backdrop) {
            backdrop.addEventListener('click', () => setMenuState(false));
        }

        navMenu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => setMenuState(false));
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
                setMenuState(false);
                toggleBtn.focus();
            }
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 768 && toggleBtn.getAttribute('aria-expanded') === 'true') {
                setMenuState(false);
            }
        });
    }

    /**
     * Smooth 0.22s fade-out exit transition when navigating between internal pages
     */
    function initPageExitTransitions() {
        if (prefersReducedMotion) return;

        let isNavigating = false;

        document.addEventListener('click', (event) => {
            if (event.defaultPrevented || isNavigating) return;
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }

            const anchor = event.target.closest('a[href]');
            if (!anchor) return;

            const rawHref = anchor.getAttribute('href');
            if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
                return;
            }
            if (anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) {
                return;
            }

            let targetUrl;
            try {
                targetUrl = new URL(anchor.href, window.location.href);
            } catch {
                return;
            }

            // Only intercept same-origin navigation to a different document
            if (targetUrl.origin !== window.location.origin) return;
            const samePath = targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search;
            if (samePath) return;

            event.preventDefault();
            isNavigating = true;
            document.body.classList.add('is-exiting');

            window.setTimeout(() => {
                window.location.href = targetUrl.href;
            }, 220);
        });
    }

    /**
     * IntersectionObserver scroll-triggered reveals with 80ms card stagger
     */
    function initScrollReveals() {
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            return;
        }

        const revealEntries = [];
        const seen = new Set();

        const addTarget = (el, delayMs) => {
            if (!el || seen.has(el)) return;
            seen.add(el);
            revealEntries.push({ el, delayMs });
        };

        // Hero & subpage header elements
        document.querySelectorAll('.hero-copy > *, .hero-panel, .subpage-hero .container > *').forEach((el, index) => {
            addTarget(el, Math.min(index, 4) * 80);
        });

        // Section headers & community banner
        document.querySelectorAll('.section-header, .community-banner').forEach((el) => {
            addTarget(el, 0);
        });

        // Adjacent grid cards & timeline items (80ms stagger)
        ['.games-grid .game-card', '.pipeline-grid .pipeline-card', '.devlog-timeline .devlog-card'].forEach((selector) => {
            document.querySelectorAll(selector).forEach((el, index) => {
                const colIndex = selector.includes('devlog-card') ? index : index % 3;
                addTarget(el, Math.min(colIndex, 3) * 80);
            });
        });

        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;

                    const target = entry.target;
                    const delay = parseInt(target.dataset.revealDelay || '0', 10);
                    target.classList.add('is-visible');

                    window.setTimeout(() => {
                        target.style.transitionDelay = '0ms';
                    }, delay + 620);

                    obs.unobserve(target);
                });
            },
            {
                threshold: 0.12,
                rootMargin: '0px 0px -32px 0px'
            }
        );

        revealEntries.forEach(({ el, delayMs }) => {
            el.classList.add('reveal-item');
            el.dataset.revealDelay = String(delayMs);
            if (delayMs > 0) {
                el.style.transitionDelay = `${delayMs}ms`;
            }
            observer.observe(el);
        });
    }

    /**
     * Expandable inline project detail panels
     */
    function initExpandablePanels() {
        document.querySelectorAll('[data-expand-toggle]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-expand-toggle');
                const panel = targetId ? document.getElementById(targetId) : null;
                if (!panel) return;

                const isExpanded = btn.getAttribute('aria-expanded') === 'true';
                btn.setAttribute('aria-expanded', String(!isExpanded));
                panel.hidden = isExpanded;
            });
        });
    }

    /**
     * Accessible devlog preview modal for Storage Unit Survival
     */
    function initDevlogModal() {
        const modal = document.getElementById('sus-devlog-modal');
        if (!modal) return;

        let lastTrigger = null;

        const openModal = (trigger) => {
            lastTrigger = trigger || document.activeElement;
            modal.hidden = false;
            window.requestAnimationFrame(() => {
                modal.classList.add('is-open');
            });
            document.body.style.overflow = 'hidden';

            const closeBtn = modal.querySelector('[data-modal-close]');
            if (closeBtn) closeBtn.focus();
        };

        const closeModal = () => {
            modal.classList.remove('is-open');
            document.body.style.overflow = '';

            const finalizeClose = () => {
                modal.hidden = true;
                if (lastTrigger && typeof lastTrigger.focus === 'function') {
                    lastTrigger.focus();
                }
            };

            if (prefersReducedMotion) {
                finalizeClose();
            } else {
                window.setTimeout(finalizeClose, 240);
            }
        };

        document.querySelectorAll('[data-modal-open="sus-devlog-modal"]').forEach((btn) => {
            btn.addEventListener('click', () => openModal(btn));
        });

        modal.querySelectorAll('[data-modal-close]').forEach((btn) => {
            btn.addEventListener('click', closeModal);
        });

        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                closeModal();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !modal.hidden) {
                closeModal();
            }
        });
    }
})();
