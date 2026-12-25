if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
        .then((registration) => {
            console.log('Service Worker registrado con éxito:', registration);
        })
        .catch((error) => {
            console.log('Error al registrar el Service Worker:', error);
        });
}

/* ============================================================ */
/* ====== SCRIPT PRINCIPAL - LA RIELERA ONLINE ====== */
/* ============================================================ */

document.addEventListener('DOMContentLoaded', function() {

    /* ============================================================ */
    /* ====== 1. REFERENCIAS A ELEMENTOS DEL DOM ====== */
    /* ============================================================ */

    const themeToggle = document.getElementById('theme-toggle');
    const logoImg = document.getElementById('logo-img');

    const radioStream = document.getElementById('radio-stream');
    const playBtn = document.getElementById('play-btn');
    const muteBtn = document.getElementById('mute-btn');
    const volumeSlider = document.getElementById('volume-slider');
    const currentSong = document.getElementById('current-song');
    const playInstruction = document.getElementById('play-instruction');

    const newsViewer = document.getElementById('news-viewer');
    const refreshNewsBtn = document.getElementById('refresh-news');

    const mainCarouselSlides = document.getElementById('main-carousel-slides');
    const mainPrevBtn = document.getElementById('main-prev-btn');
    const mainNextBtn = document.getElementById('main-next-btn');
    const mainIndicators = document.getElementById('main-carousel-indicators');

    /* ============================================================ */
    /* ====== 2. MODO OSCURO / CLARO (OSCURO POR DEFECTO) ====== */
    /* ============================================================ */

    /**
     * Aplica el tema al cargar la página.
     * - Por defecto: OSCURO (body tiene clase dark-mode desde el HTML)
     * - Solo cambia a CLARO si localStorage tiene 'darkMode' = 'disabled'
     */
    function applyTheme() {
        const icon = themeToggle.querySelector('i');
        const savedTheme = localStorage.getItem('darkMode');

        if (savedTheme === 'disabled') {
            document.body.classList.remove('dark-mode');
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        } else {
            document.body.classList.add('dark-mode');
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        }

        logoImg.src = 'imagenes/503244390_122108838188886842_101-Photoroom.png';
    }

    /**
     * Alterna entre modo oscuro y claro.
     * Guarda la preferencia en localStorage.
     */
    function toggleDarkMode() {
        const isDark = document.body.classList.contains('dark-mode');
        const icon = themeToggle.querySelector('i');

        if (isDark) {
            // Cambiar a CLARO
            document.body.classList.remove('dark-mode');
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
            localStorage.setItem('darkMode', 'disabled');
        } else {
            // Cambiar a OSCURO
            document.body.classList.add('dark-mode');
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
            localStorage.setItem('darkMode', 'enabled');
        }

        logoImg.src = 'imagenes/503244390_122108838188886842_101-Photoroom.png';
    }

    // Aplicar tema al iniciar (oscuro por defecto)
    applyTheme();

    themeToggle.addEventListener('click', toggleDarkMode);

    /* ============================================================ */
    /* ====== 3. REPRODUCTOR DE RADIO ====== */
    /* ============================================================ */

    function togglePlay() {
        if (radioStream.paused) {
            radioStream.play()
                .then(() => {
                    playBtn.innerHTML = '<i class="fas fa-pause"></i>';
                    currentSong.textContent = 'La mejor música para ti';
                    playInstruction.innerHTML = '';
                })
                .catch(e => {
                    console.log('Error al reproducir:', e);
                    playBtn.innerHTML = '<i class="fas fa-play"></i>';
                    showManualPlayButton();
                });
        } else {
            radioStream.pause();
            playBtn.innerHTML = '<i class="fas fa-play"></i>';
        }
    }

    function toggleMute() {
        radioStream.muted = !radioStream.muted;
        muteBtn.innerHTML = radioStream.muted ?
            '<i class="fas fa-volume-mute"></i>' :
            '<i class="fas fa-volume-up"></i>';
    }

    function setVolume() {
        radioStream.volume = volumeSlider.value;
        if (radioStream.volume === 0) {
            muteBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
        } else {
            muteBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
        }
    }

    function showManualPlayButton() {
        playInstruction.innerHTML = `
            <button class="manual-play-btn" onclick="initAutoplay()">
                <i class="fas fa-play"></i> Haz clic para reproducir la transmisión
            </button>
        `;
    }

    radioStream.volume = volumeSlider.value;

    playBtn.addEventListener('click', togglePlay);
    muteBtn.addEventListener('click', toggleMute);
    volumeSlider.addEventListener('input', setVolume);

    window.initAutoplay = function() {
        radioStream.play()
            .then(() => {
                playBtn.innerHTML = '<i class="fas fa-pause"></i>';
                currentSong.textContent = 'La mejor música para ti';
                playInstruction.innerHTML = '';
            })
            .catch(e => {
                console.log('Autoplay bloqueado:', e);
                showManualPlayButton();
            });
    };

    function handleFirstInteraction() {
        initAutoplay();
        document.removeEventListener('click', handleFirstInteraction);
        document.removeEventListener('keydown', handleFirstInteraction);
        document.removeEventListener('touchstart', handleFirstInteraction);
    }

    document.addEventListener('click', handleFirstInteraction, { once: true });
    document.addEventListener('keydown', handleFirstInteraction, { once: true });
    document.addEventListener('touchstart', handleFirstInteraction, { once: true });

    /* ============================================================ */
    /* ====== 4. VISOR DE NOTICIAS ====== */
    /* ============================================================ */

    refreshNewsBtn.addEventListener('click', function() {
        newsViewer.src = newsViewer.src;
    });

    /* ============================================================ */
    /* ====== 5. CARRUSEL PRINCIPAL (INFINITO) ====== */
    /* ============================================================ */

    let mainCurrentIndex = 0;
    let mainSlidesCount = 0;
    let mainVisibleSlides = 5;
    let mainAutoPlayInterval = null;
    let mainSlides = [];
    let mainOriginalSlides = [];
    let mainTotalOriginal = 0;

    function initMainCarousel() {
        const container = document.getElementById('main-carousel-slides');
        const indicatorsContainer = document.getElementById('main-carousel-indicators');

        mainOriginalSlides = Array.from(container.querySelectorAll('.carousel-slide'));
        mainTotalOriginal = mainOriginalSlides.length;

        if (mainTotalOriginal === 0) {
            container.innerHTML = '<div class="carousel-slide"><p style="text-align:center;padding:20px;">No hay publicidad disponible</p></div>';
            return;
        }

        container.innerHTML = '';
        indicatorsContainer.innerHTML = '';

        const clones = 3;
        for (let c = 0; c < clones; c++) {
            for (let i = 0; i < mainTotalOriginal; i++) {
                const originalSlide = mainOriginalSlides[i];
                const clone = originalSlide.cloneNode(true);
                container.appendChild(clone);
            }
        }

        mainSlides = container.querySelectorAll('.carousel-slide');
        mainSlidesCount = mainSlides.length;

        for (let i = 0; i < mainTotalOriginal; i++) {
            const indicator = document.createElement('div');
            indicator.classList.add('carousel-indicator');
            if (i === 0) indicator.classList.add('active');
            indicator.dataset.index = i;
            indicator.addEventListener('click', () => {
                const targetIndex = i + Math.floor((mainSlidesCount / 3) * 0.5);
                mainCurrentIndex = targetIndex;
                updateMainCarousel(true);
                resetAutoPlay();
            });
            indicatorsContainer.appendChild(indicator);
        }

        mainCurrentIndex = Math.floor((mainSlidesCount / 3) * 0.5);

        updateMainCarousel(true);
        startAutoPlay();
    }

    function updateMainCarousel(instant = false) {
        const container = document.getElementById('main-carousel-slides');
        const totalOriginal = mainTotalOriginal;

        if (mainSlidesCount === 0) return;

        mainVisibleSlides = window.innerWidth >= 768 ? 5 : 1;
        const slideWidth = 100 / mainVisibleSlides;

        if (instant) {
            container.style.transition = 'none';
        } else {
            container.style.transition = 'transform 0.5s ease';
        }

        container.style.transform = `translateX(-${mainCurrentIndex * slideWidth}%)`;

        const indicators = document.querySelectorAll('.carousel-indicator');
        if (indicators.length > 0 && totalOriginal > 0) {
            const currentRealIndex = mainCurrentIndex % totalOriginal;
            indicators.forEach((indicator, index) => {
                indicator.classList.toggle('active', index === currentRealIndex);
            });
        }

        if (!instant) {
            const totalSlides = mainSlidesCount;
            const halfClones = Math.floor(totalSlides / 3);

            if (mainCurrentIndex >= totalSlides - mainVisibleSlides) {
                setTimeout(() => {
                    container.style.transition = 'none';
                    const jumpBack = totalSlides - (halfClones * 2);
                    mainCurrentIndex = mainCurrentIndex - jumpBack;
                    container.style.transform = `translateX(-${mainCurrentIndex * slideWidth}%)`;
                    container.offsetHeight;
                }, 500);
            } else if (mainCurrentIndex < mainVisibleSlides - 1) {
                setTimeout(() => {
                    container.style.transition = 'none';
                    const jumpForward = totalSlides - (halfClones * 2);
                    mainCurrentIndex = mainCurrentIndex + jumpForward;
                    container.style.transform = `translateX(-${mainCurrentIndex * slideWidth}%)`;
                    container.offsetHeight;
                }, 500);
            }
        }
    }

    function startAutoPlay() {
        if (mainAutoPlayInterval) {
            clearInterval(mainAutoPlayInterval);
        }
        mainAutoPlayInterval = setInterval(() => {
            mainCurrentIndex += 1;
            updateMainCarousel(false);
        }, 3000);
    }

    function stopAutoPlay() {
        if (mainAutoPlayInterval) {
            clearInterval(mainAutoPlayInterval);
            mainAutoPlayInterval = null;
        }
    }

    function resetAutoPlay() {
        stopAutoPlay();
        startAutoPlay();
    }

    document.getElementById('main-prev-btn').addEventListener('click', () => {
        stopAutoPlay();
        mainCurrentIndex -= 1;
        updateMainCarousel(false);
        startAutoPlay();
    });

    document.getElementById('main-next-btn').addEventListener('click', () => {
        stopAutoPlay();
        mainCurrentIndex += 1;
        updateMainCarousel(false);
        startAutoPlay();
    });

    initMainCarousel();

    window.addEventListener('resize', () => {
        updateMainCarousel(true);
    });

    function refreshCarousel() {
        stopAutoPlay();
        initMainCarousel();
    }

    /* ============================================================ */
    /* ====== 6. ANIMACIÓN DE CARGA DEL TÍTULO ====== */
    /* ============================================================ */

    (function() {
        const puntos = document.querySelectorAll('.punto');
        const titulo = document.querySelector('.programacion-titulo');
        if (titulo) {
            titulo.addEventListener('mouseenter', () => {
                puntos.forEach((p, i) => {
                    p.style.animationDuration = '0.6s';
                    p.style.animationDelay = `${i * 0.1}s`;
                });
            });

            titulo.addEventListener('mouseleave', () => {
                puntos.forEach((p, i) => {
                    p.style.animationDuration = '1.4s';
                    p.style.animationDelay = `${i * 0.2}s`;
                });
            });
        }
    })();

    /* ============================================================ */
    /* ====== 7. BANNER HERO ====== */
    /* ============================================================ */

    (function() {
        const heroSlides = document.querySelectorAll('.hero-slide');
        const heroDots = document.querySelectorAll('.hero-dot');
        const heroPrev = document.getElementById('hero-prev');
        const heroNext = document.getElementById('hero-next');
        let heroCurrentIndex = 0;
        let heroInterval = null;
        const HERO_INTERVAL_TIME = 4000;

        function goToHeroSlide(index) {
            heroSlides.forEach(slide => slide.classList.remove('active'));
            heroDots.forEach(dot => dot.classList.remove('active'));

            heroSlides[index].classList.add('active');
            heroDots[index].classList.add('active');

            heroCurrentIndex = index;
        }

        function nextHeroSlide() {
            let nextIndex = (heroCurrentIndex + 1) % heroSlides.length;
            goToHeroSlide(nextIndex);
        }

        function prevHeroSlide() {
            let prevIndex = (heroCurrentIndex - 1 + heroSlides.length) % heroSlides.length;
            goToHeroSlide(prevIndex);
        }

        function startHeroAutoPlay() {
            if (heroInterval) {
                clearInterval(heroInterval);
            }
            heroInterval = setInterval(nextHeroSlide, HERO_INTERVAL_TIME);
        }

        function stopHeroAutoPlay() {
            if (heroInterval) {
                clearInterval(heroInterval);
                heroInterval = null;
            }
        }

        function resetHeroAutoPlay() {
            stopHeroAutoPlay();
            startHeroAutoPlay();
        }

        heroDots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                stopHeroAutoPlay();
                goToHeroSlide(index);
                startHeroAutoPlay();
            });
        });

        if (heroNext) {
            heroNext.addEventListener('click', () => {
                stopHeroAutoPlay();
                nextHeroSlide();
                startHeroAutoPlay();
            });
        }

        if (heroPrev) {
            heroPrev.addEventListener('click', () => {
                stopHeroAutoPlay();
                prevHeroSlide();
                startHeroAutoPlay();
            });
        }

        const heroBanner = document.querySelector('.hero-banner');
        if (heroBanner) {
            heroBanner.addEventListener('mouseenter', stopHeroAutoPlay);
            heroBanner.addEventListener('mouseleave', startHeroAutoPlay);
        }

        startHeroAutoPlay();

    })();

    /* ============================================================ */
    /* ====== FIN DEL SCRIPT ====== */
    /* ============================================================ */
});