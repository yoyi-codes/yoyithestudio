document.addEventListener('DOMContentLoaded', () => {
    const motionDialog = document.querySelector('.motion-dialog');
    if (motionDialog) {
        const mediaSlot = motionDialog.querySelector('.motion-dialog-media');
        const title = motionDialog.querySelector('h2');
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        document.querySelectorAll('.motion-open').forEach(button => {
            button.addEventListener('click', () => {
                const card = button.closest('.motion-card');
                const player = card.querySelector('video, iframe').cloneNode(true);
                title.textContent = card.querySelector('h2').textContent.trim();
                motionDialog.classList.toggle('is-vertical', Boolean(card.closest('.motion-track')));
                if (player instanceof HTMLVideoElement) {
                    player.controls = true;
                    player.muted = false;
                }
                mediaSlot.replaceChildren(player);
                motionDialog.showModal();
            });
        });
        motionDialog.addEventListener('close', () => mediaSlot.replaceChildren());
        motionDialog.addEventListener('click', event => {
            if (event.target === motionDialog) {
                const bounds = motionDialog.getBoundingClientRect();
                if (event.clientX < bounds.left || event.clientX > bounds.right
                    || event.clientY < bounds.top || event.clientY > bounds.bottom) motionDialog.close();
            }
        });

        const track = document.querySelector('.motion-track');
        const cards = Array.from(track.children);
        const cardStep = () => cards[1].offsetLeft - cards[0].offsetLeft;

        document.querySelectorAll('[data-motion-step]').forEach(button => {
            button.addEventListener('click', () => {
                track.scrollBy({ left: cardStep() * Number(button.dataset.motionStep), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
            });
        });

        let dragStart;
        let startScroll;
        let dragged = false;
        track.addEventListener('pointerdown', event => {
            dragged = false;
            if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a')) return;
            dragStart = event.clientX;
            startScroll = track.scrollLeft;
        });
        track.addEventListener('pointermove', event => {
            if (dragStart === undefined || !event.buttons) return;
            const distance = event.clientX - dragStart;
            if (!dragged && Math.abs(distance) < 6) return;
            if (!dragged) track.setPointerCapture(event.pointerId);
            dragged = true;
            track.classList.add('is-dragging');
            track.scrollTo({ left: startScroll - distance, behavior: 'instant' });
        });
        const stopDrag = () => {
            dragStart = undefined;
            if (!track.classList.contains('is-dragging')) return;
            const step = cardStep();
            const left = Math.round(track.scrollLeft / step) * step;
            track.classList.remove('is-dragging');
            track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
        };
        track.addEventListener('pointerup', stopDrag);
        track.addEventListener('pointercancel', stopDrag);
        track.addEventListener('pointerleave', () => {
            if (!dragged) stopDrag();
        });
        track.addEventListener('click', event => {
            if (dragged && event.detail) {
                event.preventDefault();
                event.stopPropagation();
            }
            dragged = false;
        }, true);
    }

    const carousel = document.querySelector('.work-carousel');
    if (carousel) {
        const track = carousel.querySelector('.work-track');
        const controls = carousel.querySelector('.work-controls');
        const pause = controls.querySelector('[data-pause]');
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        const slides = Array.from(track.children);
        const players = slides.map(slide => slide.querySelector('iframe, video'));
        const dots = document.createElement('div');
        dots.className = 'work-dots';
        const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
        const current = () => Math.round(track.scrollLeft / step());
        const goTo = (index, smooth = true) => {
            track.scrollTo({ left: index * step(), behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
        };
        slides.forEach((slide, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.setAttribute('aria-label', players[index]?.title || players[index]?.getAttribute('aria-label') || slide.textContent.trim());
            button.addEventListener('click', () => goTo(index));
            dots.append(button);
        });
        controls.prepend(dots);
        let inView = false;
        const syncPlayers = () => {
            const selected = current();
            players.forEach((player, index) => {
                dots.children[index].setAttribute('aria-current', String(index === selected));
                if (!player) return;
                const active = index === selected && inView && !document.hidden;
                const autoplay = active && !reducedMotion.matches && pause.getAttribute('aria-pressed') === 'false';
                if (player instanceof HTMLVideoElement) {
                    if (autoplay) {
                        player.muted = true;
                        player.play().catch(() => {});
                    } else {
                        player.pause();
                    }
                } else if (active && !player.hasAttribute('src')) {
                    player.src = player.dataset.src + (autoplay ? '?autoplay=1&muted=1&loop=1' : '');
                } else if (!active) {
                    player.removeAttribute('src');
                }
            });
        };
        const move = direction => {
            const index = current();
            const next = (index + direction + slides.length) % slides.length;
            goTo(next, Math.abs(next - index) === 1);
        };
        controls.hidden = false;
        controls.addEventListener('click', event => {
            const button = event.target.closest('button[data-direction]');
            if (button) move(Number(button.dataset.direction));
        });
        pause.addEventListener('click', () => {
            const paused = pause.getAttribute('aria-pressed') === 'false';
            pause.setAttribute('aria-pressed', String(paused));
            const player = players[current()];
            if (player instanceof HTMLIFrameElement) player.removeAttribute('src');
            syncPlayers();
        });
        let scrollTimer;
        track.addEventListener('scroll', () => {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(syncPlayers, 120);
        }, { passive: true });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                inView = entry.intersectionRatio >= 0.5;
                syncPlayers();
            }, { threshold: 0.5 }).observe(track);
        } else {
            inView = true;
        }
        document.addEventListener('visibilitychange', syncPlayers);
        reducedMotion.addEventListener('change', () => {
            const player = players[current()];
            if (player instanceof HTMLIFrameElement) player.removeAttribute('src');
            syncPlayers();
        });
        syncPlayers();
        window.setInterval(() => {
            if (inView && !document.hidden && !reducedMotion.matches && pause.getAttribute('aria-pressed') === 'false'
                && !carousel.matches(':hover, :focus-within')) {
                move(1);
            }
        }, 8500);
    }

    /* ==========================================================================
        1. VARIABLES GLOBALES Y NAVEGACIÓN MÓVIL
        ========================================================================== */
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const closeMobileMenu = document.getElementById('closeMobileMenu');
    const mobileMenu = document.getElementById('mobileMenu');
    const logo = document.querySelector('.logo-pop');
    const marqueeContainer = document.querySelector('.marquee-container');
    const wavyTickers = document.querySelectorAll('.wavy-svg');

    const mobileViewProjectsBtn = document.getElementById('mobileViewProjectsBtn');

    if (wavyTickers.length) {
        const syncWavyTickers = () => {
            wavyTickers.forEach(ticker => {
                const copy = ticker.querySelector('.wavy-copy');
                const animation = ticker.querySelector('.wavy-text-animation');
                if (!copy || !animation || typeof copy.getComputedTextLength !== 'function') return;

                const loopLength = copy.getComputedTextLength();
                if (!loopLength) return;

                // The reset now matches one complete copy, so the ticker loops without a jump.
                animation.setAttribute('to', String(-loopLength));
                animation.setAttribute('dur', `${(loopLength / 90).toFixed(2)}s`);
                if (typeof animation.beginElement === 'function') animation.beginElement();
            });
        };

        if (document.fonts?.ready) {
            document.fonts.ready.then(syncWavyTickers);
        } else {
            window.addEventListener('load', syncWavyTickers, { once: true });
        }
    }

    const initGsapExperience = () => {
        const gsapInstance = window.gsap;
        const scrollTrigger = window.ScrollTrigger;
        if (!gsapInstance) return;
        if (scrollTrigger) gsapInstance.registerPlugin(scrollTrigger);

        const motionMedia = gsapInstance.matchMedia();

        motionMedia.add('(prefers-reduced-motion: no-preference)', () => {
            const cleanup = [];
            const heroTitle = document.querySelector('.gsap-hero-title');
            const heroWords = gsapInstance.utils.toArray('.hero-word');
            const heroCarousel = document.querySelector('.gsap-hero-carousel');
            const heroActions = document.querySelector('.gsap-hero-actions');

            if (heroWords.length) {
                gsapInstance.set(heroWords, { transformOrigin: '50% 70%' });
                const heroTimeline = gsapInstance.timeline({ defaults: { ease: 'power3.out' } });

                heroTimeline.from(heroWords, {
                    yPercent: 110,
                    opacity: 0,
                    rotation: index => [-4, 3, -2, 4][index % 4],
                    duration: 0.9,
                    stagger: 0.11,
                    ease: 'back.out(1.45)'
                });

                if (heroCarousel) {
                    heroTimeline.from(heroCarousel, {
                        y: 34,
                        opacity: 0,
                        scale: 0.985,
                        duration: 0.75
                    }, '-=0.48');
                }

                if (heroActions?.children.length) {
                    heroTimeline.from(heroActions, {
                        y: 22,
                        opacity: 0,
                        duration: 0.55
                    }, '-=0.38');
                }

                if (heroTitle) {
                    const bounceWords = () => {
                        gsapInstance.fromTo(heroWords, { scale: 0.94 }, {
                            scale: 1,
                            duration: 0.72,
                            stagger: { each: 0.05, from: 'random' },
                            ease: 'elastic.out(1, 0.35)',
                            overwrite: 'auto'
                        });
                    };
                    heroTitle.addEventListener('pointerdown', bounceWords);
                    cleanup.push(() => heroTitle.removeEventListener('pointerdown', bounceWords));
                }
            }

            const siteCredit = document.querySelector('.gsap-site-credit');
            if (siteCredit && scrollTrigger) {
                const creditLines = gsapInstance.utils.toArray('.site-credit__line', siteCredit);
                const creditHighlights = gsapInstance.utils.toArray('.site-credit__highlight', siteCredit);
                const creditSpark = siteCredit.querySelector('.site-credit__spark');
                const creditSignature = siteCredit.querySelector('.site-credit__signature');
                const creditRule = siteCredit.querySelector('.site-credit__rule');
                const creditTimeline = gsapInstance.timeline({
                    scrollTrigger: {
                        trigger: siteCredit,
                        start: 'top 82%',
                        once: true
                    },
                    defaults: { ease: 'power3.out' }
                });

                gsapInstance.set(creditHighlights, { '--highlight-progress': 0 });

                if (creditRule) {
                    creditTimeline.from(creditRule, {
                        scaleX: 0,
                        duration: 0.7
                    });
                }

                if (creditSpark) {
                    creditTimeline.from(creditSpark, {
                        scale: 0.45,
                        rotation: -55,
                        opacity: 0,
                        duration: 0.72,
                        ease: 'back.out(1.8)'
                    }, '-=0.52');
                }

                if (creditLines.length) {
                    creditTimeline.from(creditLines, {
                        y: 34,
                        opacity: 0,
                        duration: 0.68,
                        stagger: 0.12
                    }, '-=0.48');
                }

                if (creditHighlights.length) {
                    creditTimeline.to(creditHighlights, {
                        '--highlight-progress': 1,
                        duration: 0.55,
                        stagger: 0.12,
                        ease: 'power2.out'
                    }, '-=0.28');
                }

                if (creditSignature) {
                    creditTimeline.from(creditSignature, {
                        x: -18,
                        opacity: 0,
                        duration: 0.48
                    }, '-=0.34');
                }
            }

            const cta = document.querySelector('.gsap-cta');
            if (cta && scrollTrigger) {
                const ctaLines = gsapInstance.utils.toArray('.gsap-cta-line', cta);
                const ctaButton = cta.querySelector('.gsap-cta-button');
                const ctaTimeline = gsapInstance.timeline({
                    scrollTrigger: {
                        trigger: cta,
                        start: 'top 82%',
                        once: true
                    }
                });

                if (ctaLines[0]) {
                    ctaTimeline.from(ctaLines[0], {
                        x: -54,
                        opacity: 0,
                        duration: 0.68,
                        ease: 'power3.out'
                    });
                }

                if (ctaLines[1]) {
                    ctaTimeline.from(ctaLines[1], {
                        scale: 0.78,
                        rotation: -3,
                        opacity: 0,
                        duration: 0.78,
                        ease: 'back.out(1.65)'
                    }, '-=0.36');
                }

                if (ctaButton) {
                    ctaTimeline.from(ctaButton, {
                        y: 28,
                        opacity: 0,
                        duration: 0.55,
                        ease: 'power3.out'
                    }, '-=0.3');
                }
            }

            return () => cleanup.forEach(removeListener => removeListener());
        });

        motionMedia.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
            const projects = document.querySelector('#projects');
            const heading = projects?.querySelector('.gsap-projects-heading');
            const cards = projects ? gsapInstance.utils.toArray('.draggable-card-wrapper', projects) : [];
            if (!projects || !cards.length || !scrollTrigger) return;

            const projectsTimeline = gsapInstance.timeline({
                scrollTrigger: {
                    trigger: projects,
                    start: 'top 78%',
                    once: true
                }
            });

            if (heading) {
                projectsTimeline.from(heading, {
                    y: 34,
                    opacity: 0,
                    duration: 0.6,
                    ease: 'power3.out'
                });
            }

            projectsTimeline.from(cards, {
                y: 76,
                opacity: 0,
                scale: 0.92,
                rotation: index => [-4, 3, -2, 4][index % 4],
                duration: 0.82,
                stagger: 0.12,
                ease: 'back.out(1.35)',
                onComplete: () => gsapInstance.set(cards, { clearProps: 'transform,opacity' })
            }, '-=0.28');
        });

        const artFinale = document.querySelector('.art-finale');
        if (artFinale && scrollTrigger) {
            motionMedia.add('(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
                const layers = [
                    ['.art-finale__shape--circle', -26, 26],
                    ['.art-finale__shape--diamond', 16, -16],
                    ['.art-finale__visual', 12, -12]
                ];

                layers.forEach(([selector, startY, endY]) => {
                    gsapInstance.fromTo(artFinale.querySelector(selector), { y: startY }, {
                        y: endY,
                        ease: 'none',
                        scrollTrigger: {
                            trigger: artFinale,
                            start: 'top bottom',
                            end: 'clamp(bottom top)',
                            scrub: 0.3
                        }
                    });
                });
            });
        }

        motionMedia.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
            const cleanup = [];
            const heroTitle = document.querySelector('.gsap-hero-title');
            const heroWords = gsapInstance.utils.toArray('.hero-word');

            if (heroTitle && heroWords.length) {
                const xSetters = heroWords.map(word => gsapInstance.quickTo(word, 'x', { duration: 0.5, ease: 'power3.out' }));
                const ySetters = heroWords.map(word => gsapInstance.quickTo(word, 'y', { duration: 0.5, ease: 'power3.out' }));
                const rotationSetters = heroWords.map(word => gsapInstance.quickTo(word, 'rotation', { duration: 0.5, ease: 'power3.out' }));

                const moveWords = event => {
                    const bounds = heroTitle.getBoundingClientRect();
                    const pointerX = (event.clientX - bounds.left) / bounds.width - 0.5;
                    const pointerY = (event.clientY - bounds.top) / bounds.height - 0.5;

                    heroWords.forEach((word, index) => {
                        const direction = index % 2 ? -1 : 1;
                        const depth = 10 + index * 4;
                        xSetters[index](pointerX * depth * direction);
                        ySetters[index](pointerY * (8 + index * 2));
                        rotationSetters[index](pointerX * 3 * direction);
                    });
                };

                const resetWords = () => {
                    heroWords.forEach((word, index) => {
                        xSetters[index](0);
                        ySetters[index](0);
                        rotationSetters[index](0);
                    });
                };

                heroTitle.addEventListener('pointermove', moveWords);
                heroTitle.addEventListener('pointerleave', resetWords);
                cleanup.push(() => heroTitle.removeEventListener('pointermove', moveWords));
                cleanup.push(() => heroTitle.removeEventListener('pointerleave', resetWords));

                heroWords.forEach((word, index) => {
                    const liftWord = () => gsapInstance.to(word, {
                        scale: 1.075,
                        duration: 0.28,
                        ease: 'back.out(2)',
                        overwrite: 'auto'
                    });
                    const lowerWord = () => gsapInstance.to(word, {
                        scale: 1,
                        duration: 0.3,
                        ease: 'power3.out',
                        overwrite: 'auto'
                    });
                    word.addEventListener('pointerenter', liftWord);
                    word.addEventListener('pointerleave', lowerWord);
                    cleanup.push(() => word.removeEventListener('pointerenter', liftWord));
                    cleanup.push(() => word.removeEventListener('pointerleave', lowerWord));
                });
            }

            const siteCredit = document.querySelector('.gsap-site-credit');
            const creditSpark = siteCredit?.querySelector('.site-credit__spark');
            if (siteCredit && creditSpark) {
                const moveSparkX = gsapInstance.quickTo(creditSpark, 'x', { duration: 0.5, ease: 'power3.out' });
                const moveSparkY = gsapInstance.quickTo(creditSpark, 'y', { duration: 0.5, ease: 'power3.out' });
                const rotateSpark = gsapInstance.quickTo(creditSpark, 'rotation', { duration: 0.55, ease: 'power3.out' });
                const moveCreditSpark = event => {
                    const bounds = siteCredit.getBoundingClientRect();
                    const pointerX = (event.clientX - bounds.left) / bounds.width - 0.5;
                    const pointerY = (event.clientY - bounds.top) / bounds.height - 0.5;
                    moveSparkX(pointerX * 24);
                    moveSparkY(pointerY * 18);
                    rotateSpark(pointerX * 16);
                };
                const resetCreditSpark = () => {
                    moveSparkX(0);
                    moveSparkY(0);
                    rotateSpark(0);
                };

                siteCredit.addEventListener('pointermove', moveCreditSpark);
                siteCredit.addEventListener('pointerleave', resetCreditSpark);
                cleanup.push(() => siteCredit.removeEventListener('pointermove', moveCreditSpark));
                cleanup.push(() => siteCredit.removeEventListener('pointerleave', resetCreditSpark));
            }

            const ctaButton = document.querySelector('.gsap-cta-button');
            if (ctaButton) {
                const arrow = ctaButton.querySelector('svg');
                const moveButton = event => {
                    const bounds = ctaButton.getBoundingClientRect();
                    gsapInstance.to(ctaButton, {
                        x: (event.clientX - bounds.left - bounds.width / 2) * 0.12,
                        y: (event.clientY - bounds.top - bounds.height / 2) * 0.18,
                        duration: 0.32,
                        ease: 'power3.out',
                        overwrite: 'auto'
                    });
                };
                const resetButton = () => {
                    gsapInstance.to(ctaButton, { x: 0, y: 0, scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.45)' });
                    if (arrow) gsapInstance.to(arrow, { x: 0, duration: 0.3, ease: 'power3.out' });
                };
                const nudgeArrow = () => {
                    gsapInstance.to(ctaButton, { scale: 1.04, duration: 0.28, ease: 'power3.out' });
                    if (arrow) gsapInstance.to(arrow, { x: 7, duration: 0.28, ease: 'power3.out' });
                };

                ctaButton.addEventListener('pointermove', moveButton);
                ctaButton.addEventListener('pointerenter', nudgeArrow);
                ctaButton.addEventListener('pointerleave', resetButton);
                cleanup.push(() => ctaButton.removeEventListener('pointermove', moveButton));
                cleanup.push(() => ctaButton.removeEventListener('pointerenter', nudgeArrow));
                cleanup.push(() => ctaButton.removeEventListener('pointerleave', resetButton));
            }

            return () => cleanup.forEach(removeListener => removeListener());
        });
    };

    initGsapExperience();

    const initialVisit = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
    const initialSection = ['#projects', '#art-finale'].includes(window.location.hash)
        ? document.querySelector(window.location.hash)
        : null;
    if (initialVisit && initialSection) {
        requestAnimationFrame(() => initialSection.scrollIntoView({ behavior: 'instant' }));
    }

    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => mobileMenu.classList.add('active'));
    }

    if (mobileViewProjectsBtn && mobileMenu) {
        mobileViewProjectsBtn.addEventListener('click', () => mobileMenu.classList.add('active'));
    }

    if (closeMobileMenu && mobileMenu) {
        closeMobileMenu.addEventListener('click', () => mobileMenu.classList.remove('active'));
    }
    document.querySelectorAll('.mobile-nav-link').forEach(link => {
        link.addEventListener('click', () => mobileMenu.classList.remove('active'));
    });

    if (logo) {
        logo.addEventListener('mouseenter', () => {
            logo.animate([{
                    transform: 'scale(1) rotate(0deg)'
                },
                {
                    transform: 'scale(1.3) rotate(-5deg)'
                },
                {
                    transform: 'scale(1.1) rotate(3deg)'
                },
                {
                    transform: 'scale(1.2) rotate(-2deg)'
                }
            ], {
                duration: 400,
                easing: 'ease-out',
                fill: 'forwards'
            });
        });

        logo.addEventListener('mouseleave', () => {
            logo.style.transition = "transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
            logo.style.transform = "scale(1) rotate(0deg)";
        });
    }

    /* ==========================================================================
        2. REVEAL AL HACER SCROLL
        ========================================================================== */
    const reveals = document.querySelectorAll('.reveal-on-scroll');
    if (reveals.length && 'IntersectionObserver' in window) {
        const desktopMotion = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
        const observer = new IntersectionObserver(entries => {
            entries.forEach(({ target, isIntersecting }) => {
                if (!isIntersecting) return;
                target.classList.add('is-visible');
                observer.unobserve(target);
            });
        }, { rootMargin: '0px 0px -60px 0px', threshold: 0.15 });

        const syncReveals = () => {
            observer.disconnect();
            reveals.forEach(element => {
                element.classList.toggle('reveal-pending', desktopMotion.matches);
                if (desktopMotion.matches && !element.classList.contains('is-visible')) observer.observe(element);
            });
        };

        desktopMotion.addEventListener('change', syncReveals);
        syncReveals();
    }

    document.querySelectorAll('.bio-poster').forEach(poster => {
        poster.addEventListener('click', () => {
            poster.focus({ preventScroll: true });
            poster.getAnimations({ subtree: true }).forEach(animation => {
                animation.currentTime = 0;
                animation.play();
            });
        });
    });

    /* ==========================================================================
        3. MARQUEE INTERACTIVO
        ========================================================================== */
    if (marqueeContainer) {
        marqueeContainer.addEventListener('mouseenter', () => {
            marqueeContainer.style.transition = "transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
            marqueeContainer.style.transform = "rotate(-2deg) translateY(-15px) scale(1.03)";
        });
        marqueeContainer.addEventListener('mouseleave', () => {
            marqueeContainer.style.transform = "rotate(-1deg) translateY(0) scale(1)";
        });
        marqueeContainer.addEventListener('mousemove', (e) => {
            const {
                offsetX,
                target
            } = e;
            const width = target.clientWidth;
            const tilt = ((offsetX / width) - 0.5) * 4;
            marqueeContainer.style.transform = `rotate(${tilt - 1}deg) translateY(-15px) scale(1.03)`;
        });
    }

    /* ==========================================================================
        4. TARJETAS ARRASTRABLES / DRAG AND DROP
        ========================================================================== */
    const sortableCards = document.getElementById('sortable-cards');
    if (sortableCards && typeof Sortable !== 'undefined') {
        new Sortable(sortableCards, {
            animation: 300,
            ghostClass: 'sortable-ghost',
            dragClass: 'sortable-drag',
            delay: 100,
            delayOnTouchOnly: true,
            onStart: function () {
                document.body.classList.add('is-dragging');
            },
            onEnd: function () {
                setTimeout(() => document.body.classList.remove('is-dragging'), 100);
            }
        });

        const projectLinks = document.querySelectorAll('.project-card');
        projectLinks.forEach(link => {
            link.addEventListener('click', function (e) {
                if (document.body.classList.contains('is-dragging')) {
                    e.preventDefault();
                }
            });
        });
    }

    /* ==========================================================================
       5. INSIDE YOYI'S MIND 
       ========================================================================== */
    const currentLang = document.documentElement.lang;

    const mindItems = [{
            name: currentLang === 'es' ? 'Auriculares Marshall' : 'Marshall Headphones',
            img: '../assets/branding/auriculares-item.webp',
            x: -380,
            y: -180
        },
        {
            name: currentLang === 'es' ? 'Vestidos largos y coloridos' : 'Colorful maxi dresses',
            img: '../assets/branding/vestidoamarillo-item.webp',
            x: 450,
            y: -180
        },
        {
            name: currentLang === 'es' ? 'Frutas Tropicales' : 'Tropical Fruits',
            img: '../assets/branding/frutas-item.webp',
            x: -450,
            y: 100
        },
        {
            name: currentLang === 'es' ? 'Armar Playlists en Spotify' : 'Creating Spotify Playlists',
            img: '../assets/branding/laptop-item.webp',
            x: 400,
            y: 120,
            large: true
        },
        {
            name: currentLang === 'es' ? 'Andar en rollers' : 'Rollerskating',
            img: '../assets/branding/rioroller-item.webp',
            x: -180,
            y: -380
        },
        {
            name: currentLang === 'es' ? 'Acumular nike dunks' : 'Nike Dunk Low Enthusiast',
            img: '../assets/branding/shoe1-item.webp',
            x: 200,
            y: -380
        }
    ];

    const headTrigger = document.getElementById('yoyi-head-trigger');
    const floatingContainer = document.getElementById('floating-items');
    let mindIsOpen = false;

    if (headTrigger && floatingContainer) {
        const clickLabel = document.createElement('div');
        clickLabel.className = 'click-me-label';
        clickLabel.textContent = 'CLICK ME';
        headTrigger.appendChild(clickLabel);

        headTrigger.addEventListener('click', () => {
            mindIsOpen = !mindIsOpen;
            headTrigger.classList.toggle('is-open', mindIsOpen);
            clickLabel.style.opacity = mindIsOpen ? '0' : '1';
            clickLabel.style.pointerEvents = mindIsOpen ? 'none' : 'auto';

            if (mindIsOpen) {
                renderMindItems();
            } else {
                const items = document.querySelectorAll('.mind-item');
                items.forEach(item => {
                    item.style.transform = 'translate(-50%, -50%) scale(0)';
                    item.style.opacity = '0';
                    setTimeout(() => item.remove(), 800);
                });
            }
        });

        function renderMindItems() {
            floatingContainer.innerHTML = '';
            mindItems.forEach((item, index) => {
                const div = document.createElement('div');
                div.className = 'mind-item';
                const targetX = `calc(-50% + ${item.x}px)`;
                const targetY = `calc(-50% + ${item.y}px)`;
                div.style.setProperty('--target-x', targetX);
                div.style.setProperty('--target-y', targetY);

                div.innerHTML = `
            <img src="${item.img}" alt="${item.name}" ${item.large ? 'class="img-large"' : ''}>
            <div class="item-title">${item.name}</div>
        `;
                floatingContainer.appendChild(div);

                setTimeout(() => {
                    div.style.transform = `translate(${targetX}, ${targetY}) scale(1)`;
                    div.style.opacity = '1';
                    setTimeout(() => div.classList.add('active'), 800);
                }, index * 120);
            });
        }
    }

    /* ==========================================================================
        6. AUDIOVISUAL - REPRODUCTOR CON CLICK
        ========================================================================== */
    const videoWrappers = document.querySelectorAll('.video-wrapper');
    if (videoWrappers.length > 0) {
        videoWrappers.forEach(wrapper => {
            const video = wrapper.querySelector('video');
            const overlay = wrapper.querySelector('.play-overlay');

            if (video && overlay) {
                wrapper.addEventListener('click', () => {
                    if (video.paused) {
                        video.play();
                        overlay.style.opacity = '0';
                        overlay.style.pointerEvents = 'none';
                    } else {
                        video.pause();
                        overlay.style.opacity = '1';
                    }
                });
            }
        });
    }

    /* ==========================================================================
        7. BRANDING - NAVEGACIÓN
        ========================================================================== */
    const gridView = document.getElementById('projects-grid');
    const detailsContainer = document.getElementById('project-details-container');
    const closeBtn = document.getElementById('btn-close-project');
    const cardItems = document.querySelectorAll('.project-card-item');
    const detailContents = document.querySelectorAll('.project-detail-content');

    if (gridView && detailsContainer && closeBtn && cardItems.length > 0) {
        let brandingGridScrollY = 0;
        const brandingScroller = gridView.closest('#app-wrapper') ?? document.scrollingElement;
        const projectIds = new Set(Array.from(cardItems, card => card.getAttribute('data-project')));

        const progress = document.createElement('div');
        progress.className = 'case-progress';
        progress.setAttribute('role', 'progressbar');
        progress.setAttribute('aria-label', currentLang === 'es' ? 'Progreso del proyecto' : 'Project progress');
        progress.setAttribute('aria-valuenow', '0');
        const progressBar = document.createElement('div');
        progressBar.className = 'case-progress__bar';
        progress.append(progressBar);
        document.body.append(progress);

        const setProgress = window.gsap?.quickSetter(progressBar, 'scaleX') ?? (value => {
            progressBar.style.setProperty('--case-progress', value);
        });
        let progressFrame = null;
        const updateCaseProgress = () => {
            progressFrame = null;
            if (detailsContainer.classList.contains('hidden')) {
                progress.classList.remove('is-visible');
                setProgress(0);
                return;
            }

            const viewportHeight = document.documentElement.clientHeight;
            const { top, bottom, height } = detailsContainer.getBoundingClientRect();
            const startOffset = parseFloat(getComputedStyle(detailsContainer).scrollMarginTop) || 0;
            const travel = height + startOffset - viewportHeight;
            const isLongCase = travel >= viewportHeight * 0.75;
            const isAtCase = top <= startOffset + 1 && bottom > 0;
            progress.classList.toggle('is-visible', isLongCase && isAtCase);
            if (!isLongCase) return;

            const fraction = Math.min(1, Math.max(0, (startOffset - top) / travel));
            progress.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
            setProgress(fraction);
        };
        const scheduleCaseProgress = () => {
            if (progressFrame === null) progressFrame = requestAnimationFrame(updateCaseProgress);
        };

        document.addEventListener('scroll', scheduleCaseProgress, { capture: true, passive: true });
        window.addEventListener('resize', scheduleCaseProgress);
        if ('ResizeObserver' in window) new ResizeObserver(scheduleCaseProgress).observe(detailsContainer);

        const getProjectFromHash = () => {
            const projectId = window.location.hash.replace('#', '');
            return projectIds.has(projectId) ? projectId : null;
        };

        const showBrandingProject = (projectId, behavior = 'smooth') => {
            if (!projectIds.has(projectId)) return;

            gridView.classList.add('hidden');
            detailsContainer.classList.remove('hidden');
            detailContents.forEach(content => content.classList.toggle('hidden', content.id !== projectId));
            scheduleCaseProgress();

            requestAnimationFrame(() => {
                detailsContainer.scrollIntoView({ behavior, block: 'start' });
            });
        };

        const showBrandingGrid = (scrollY = brandingGridScrollY) => {
            detailsContainer.classList.add('hidden');
            detailContents.forEach(content => content.classList.add('hidden'));
            gridView.classList.remove('hidden');
            scheduleCaseProgress();

            requestAnimationFrame(() => {
                brandingScroller.scrollTo({ top: scrollY, behavior: 'instant' });
            });
        };

        const openBrandingProject = card => {
            const projectId = card.getAttribute('data-project');
            if (!projectIds.has(projectId)) return;

            brandingGridScrollY = brandingScroller.scrollTop;
            window.history.replaceState({
                brandingView: 'grid',
                gridScrollY: brandingGridScrollY
            }, '', `${window.location.pathname}${window.location.search}`);
            window.history.pushState({
                brandingProject: projectId,
                gridScrollY: brandingGridScrollY
            }, '', `#${projectId}`);
            showBrandingProject(projectId);
        };

        cardItems.forEach(card => {
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.addEventListener('click', () => openBrandingProject(card));
            card.addEventListener('keydown', event => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                openBrandingProject(card);
            });
        });

        closeBtn.addEventListener('click', () => {
            if (window.history.state?.brandingProject) {
                window.history.back();
                return;
            }

            window.history.replaceState({ brandingView: 'grid', gridScrollY: 0 }, '', `${window.location.pathname}${window.location.search}`);
            showBrandingGrid(0);
        });

        window.addEventListener('popstate', event => {
            const projectId = getProjectFromHash();
            if (projectId) {
                brandingGridScrollY = event.state?.gridScrollY ?? brandingGridScrollY;
                showBrandingProject(projectId, 'auto');
                return;
            }

            const savedScrollY = event.state?.gridScrollY ?? brandingGridScrollY;
            showBrandingGrid(savedScrollY);
        });

        const initialProject = getProjectFromHash();
        if (initialProject) {
            showBrandingProject(initialProject, 'auto');
        }
    }

    /* ==========================================================================
        8. ART - MODAL
        ========================================================================== */
    const artCards = document.querySelectorAll('.art-card');
    const artOverlay = document.getElementById('art-overlay');
    const overlayImg = document.getElementById('overlay-img');
    const overlayVideo = document.getElementById('overlay-video');
    const overlayTitle = document.getElementById('overlay-title');

    if (artCards.length > 0 && artOverlay) {
        artCards.forEach(card => {
            card.addEventListener('click', () => {
                const mediaElement = card.querySelector('img, video');
                const title = card.getAttribute('data-title');

                if (overlayTitle) overlayTitle.textContent = title;

                if (overlayImg) overlayImg.classList.add('hidden');
                if (overlayVideo) {
                    overlayVideo.classList.add('hidden');
                    overlayVideo.pause();
                }

                if (mediaElement) {
                    if (mediaElement.tagName === 'VIDEO') {
                        if (overlayVideo) {
                            overlayVideo.src = mediaElement.src;
                            overlayVideo.classList.remove('hidden');
                            overlayVideo.play();
                        }
                    } else {
                        if (overlayImg) {
                            overlayImg.src = mediaElement.src;
                            overlayImg.classList.remove('hidden');
                        }
                    }
                }

                artOverlay.classList.remove('opacity-0', 'pointer-events-none');
                artOverlay.classList.add('opacity-100', 'pointer-events-auto');
            });
        });

        artOverlay.addEventListener('click', () => {
            artOverlay.classList.remove('opacity-100', 'pointer-events-auto');
            artOverlay.classList.add('opacity-0', 'pointer-events-none');
            if (overlayVideo) overlayVideo.pause();
        });
    }

    /* ==========================================================================
        9. P5.JS - EYEBALL BUDDY
        ========================================================================== */
    if (document.getElementById('eyeball-buddy-container') && typeof p5 !== 'undefined') {
        new p5(function (p) {
            const EYE_SIZE = 38;
            const PUPIL_SIZE = 18;
            const PUPIL_OFFSET = 9;
            const EYE_GAP = 54;
            const BODY_W = 130;
            const BODY_H = 80;
            const PEEK_AMOUNT = 58;

            let canvasEl;
            let mouseGlobalX = 0;
            let mouseGlobalY = 0;

            document.addEventListener('mousemove', function (e) {
                mouseGlobalX = e.clientX;
                mouseGlobalY = e.clientY;
            });

            p.setup = function () {
                let cnv = p.createCanvas(BODY_W + 40, PEEK_AMOUNT + 20);
                canvasEl = cnv.elt;
                cnv.parent('eyeball-buddy-container');
                p.angleMode(p.DEGREES);
                p.noStroke();
            };

            p.draw = function () {
                p.clear();
                const rect = canvasEl.getBoundingClientRect();
                const localMX = mouseGlobalX - rect.left;
                const localMY = mouseGlobalY - rect.top;
                const cx = p.width / 2;

                p.fill('#1C1C1C');
                p.rect(cx - BODY_W / 2, 10, BODY_W, BODY_H + 20, 30, 30, 0, 0);

                p.noFill();
                p.stroke('#F6C445');
                p.strokeWeight(3);
                p.rect(cx - BODY_W / 2, 10, BODY_W, BODY_H + 20, 30, 30, 0, 0);
                p.noStroke();

                const eyeY = 34;
                const leftX = cx - EYE_GAP / 2;
                const rightX = cx + EYE_GAP / 2;

                drawEye(p, leftX, eyeY, localMX, localMY);
                drawEye(p, rightX, eyeY, localMX, localMY);
            };

            function drawEye(p, ex, ey, mx, my) {
                p.fill(255);
                p.ellipse(ex, ey, EYE_SIZE, EYE_SIZE);

                const angle = p.atan2(my - ey, mx - ex);
                p.push();
                p.translate(ex, ey);
                p.rotate(angle);
                p.fill(30);
                p.ellipse(PUPIL_OFFSET, 0, PUPIL_SIZE, PUPIL_SIZE);

                p.fill(255);
                p.ellipse(PUPIL_OFFSET + 3, -3, 5, 5);
                p.pop();
            }
        });
    }

    /* ==========================================================================
        10. P5.JS - FONDO 3D BLURRY PARA EL HERO (INDEX)
        ========================================================================== */
    if (document.getElementById('p5-bg-container') && typeof p5 !== 'undefined') {
        new p5(function (p) {
            let shapes = [];
            const palette = ['#F4939D', '#F6C445', '#538F50', '#7DC3D1'];

            p.setup = function () {
                let cnv = p.createCanvas(p.windowWidth, p.windowHeight, p.WEBGL);
                cnv.parent('p5-bg-container');
                p.noStroke();

                for (let i = 0; i < 6; i++) {
                    shapes.push({
                        type: p.random(['sphere', 'box', 'torus', 'cone']),
                        x: p.random(-p.width / 2, p.width / 2),
                        y: p.random(-p.height / 2, p.height / 2),
                        z: p.random(-200, 100),
                        rx: p.random(p.TWO_PI),
                        ry: p.random(p.TWO_PI),
                        speedX: p.random(-0.5, 0.5),
                        speedY: p.random(-0.5, 0.5),
                        rotSpeedX: p.random(-0.01, 0.01),
                        rotSpeedY: p.random(-0.01, 0.01),
                        color: p.color(p.random(palette))
                    });
                }
            };

            p.draw = function () {
                p.clear();

                p.ambientLight(150);
                p.directionalLight(255, 255, 255, 0.5, 0.5, -1);

                for (let s of shapes) {
                    p.push();
                    p.translate(s.x, s.y, s.z);
                    p.rotateX(s.rx);
                    p.rotateY(s.ry);

                    p.ambientMaterial(s.color);

                    if (s.type === 'sphere') p.sphere(120);
                    else if (s.type === 'box') p.box(160);
                    else if (s.type === 'torus') p.torus(100, 40);
                    else if (s.type === 'cone') p.cone(100, 150);

                    p.pop();

                    s.x += s.speedX;
                    s.y += s.speedY;
                    s.rx += s.rotSpeedX;
                    s.ry += s.rotSpeedY;

                    if (s.x < -p.width / 1.5 || s.x > p.width / 1.5) s.speedX *= -1;
                    if (s.y < -p.height / 1.5 || s.y > p.height / 1.5) s.speedY *= -1;
                }
            };

            p.windowResized = function () {
                p.resizeCanvas(p.windowWidth, p.windowHeight);
            };
        });
    }

    /* ==========================================================================
        11. NUEVO: LIGHTBOX GENÉRICO 
        ========================================================================== */
    const lightboxTriggers = document.querySelectorAll('.lightbox-trigger');
    const avOverlay = document.getElementById('audiovisual-overlay');
    const avOverlayImg = document.getElementById('av-overlay-img');

    if (lightboxTriggers.length > 0 && avOverlay && avOverlayImg) {
        lightboxTriggers.forEach(trigger => {
            trigger.addEventListener('click', () => {
                const img = trigger.querySelector('img');
                if (img) {
                    avOverlayImg.src = img.src;
                    avOverlay.classList.remove('opacity-0', 'pointer-events-none');
                    avOverlay.classList.add('opacity-100', 'pointer-events-auto');
                }
            });
        });

        avOverlay.addEventListener('click', () => {
            avOverlay.classList.remove('opacity-100', 'pointer-events-auto');
            avOverlay.classList.add('opacity-0', 'pointer-events-none');
        });
    }

});

/* ==========================================================================
    12. LOAD MORE ART
    ========================================================================== */
const artItems = document.querySelectorAll('.art-card');
const loadMoreBtn = document.getElementById('loadMoreArtBtn');
let currentItemsToShow = 4;

if (loadMoreBtn && artItems.length > 0) {
    const updateArtVisibility = () => {
        if (window.innerWidth < 1024) {
            artItems.forEach((item, index) => {
                if (index >= currentItemsToShow) {
                    item.style.display = 'none';
                } else {
                    item.style.display = 'flex';
                }
            });

            if (currentItemsToShow >= artItems.length) {
                loadMoreBtn.style.display = 'none';
            } else {
                loadMoreBtn.style.display = 'block';
            }
        } else {
            artItems.forEach(item => item.style.display = 'flex');
            loadMoreBtn.style.display = 'none';
        }
    };

    updateArtVisibility();
    window.addEventListener('resize', updateArtVisibility);

    loadMoreBtn.addEventListener('click', () => {
        currentItemsToShow += 4;
        updateArtVisibility();
    });
}

/* ==========================================================================
    13. LOAD MORE BRANDING
    ========================================================================== */
const brandingItems = document.querySelectorAll('.project-card-item');
const loadMoreBrandingBtn = document.getElementById('loadMoreBrandingBtn');
let currentBrandingToShow = 4;

if (loadMoreBrandingBtn && brandingItems.length > 0) {
    const updateBrandingVisibility = () => {
        if (window.innerWidth < 1024) {
            brandingItems.forEach((item, index) => {
                if (index >= currentBrandingToShow) {
                    item.style.display = 'none';
                } else {
                    item.style.display = 'flex';
                }
            });

            if (currentBrandingToShow >= brandingItems.length) {
                loadMoreBrandingBtn.style.display = 'none';
            } else {
                loadMoreBrandingBtn.style.display = 'block';
            }
        } else {
            brandingItems.forEach(item => item.style.display = 'flex');
            loadMoreBrandingBtn.style.display = 'none';
        }
    };

    updateBrandingVisibility();
    window.addEventListener('resize', updateBrandingVisibility);

    loadMoreBrandingBtn.addEventListener('click', () => {
        currentBrandingToShow += 4;
        updateBrandingVisibility();
    });
}

/* ==========================================================================
    14. CAMBIO DE IDIOMA GENÉRICO (LANGUAGE SWITCHER)
    ========================================================================== */
window.switchLanguage = function (newLang) {
    const currentPath = window.location.pathname;
    if (currentPath.includes('/en/') || currentPath.includes('/es/')) {
        const newPath = currentPath.replace(/\/(en|es)\//, `/${newLang}/`);
        window.location.href = newPath;
    } else {
        window.location.href = `/${newLang}/`;
    }
};
