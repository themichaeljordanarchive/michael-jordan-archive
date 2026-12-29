window.addEventListener('load', function () {
  // NAV
  const navBtn = document.querySelector('.nav-toggle');

  if (navBtn) {
    navBtn.addEventListener('click', function () {
      const isOpen = document.body.classList.toggle('nav-open');
      navBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Each slide owns its caption and destination.
  const heroCarousel = document.querySelector('.hero-carousel');
  const track = document.getElementById('heroTrack');
  const prevBtn = document.querySelector('.hero-prev');
  const nextBtn = document.querySelector('.hero-next');
  const captionTitle = document.getElementById('heroCaptionTitle');
  const captionSub = document.getElementById('heroCaptionSub');
  const captionLink = document.getElementById('heroCaptionLink');
  const artifactLink = document.getElementById('heroArtifactLink');
  const hero = document.querySelector('.hero-2026');

  if (heroCarousel && track) {
    const realSlides = Array.from(track.querySelectorAll('.hero-slide'));
    const totalReal = realSlides.length;

    if (totalReal > 1) {
      const firstClone = realSlides[0].cloneNode(true);
      const lastClone = realSlides[totalReal - 1].cloneNode(true);

      track.insertBefore(lastClone, realSlides[0]);
      track.appendChild(firstClone);

      let index = 1;
      let heroTimer = null;
      let isTransitioning = false;

      const computedTransition = window.getComputedStyle(track).transition;
      const TRANSITION_ON =
        computedTransition && computedTransition !== 'all 0s ease 0s'
          ? computedTransition
          : 'transform 600ms ease';

      function updateCaption() {
        const realIndex = ((index - 1 + totalReal) % totalReal);
        const slide = realSlides[realIndex];
        const item = {
          title: slide.dataset.heroTitle,
          sub: slide.dataset.heroSub,
          href: slide.dataset.heroHref,
          label: slide.dataset.heroLabel
        };
        hero.classList.toggle('hero-record-active', realSlides[realIndex].classList.contains('hero-record'));
        if (captionTitle) captionTitle.textContent = item.title;
        if (captionSub) captionSub.textContent = item.sub;
        if (captionLink) {
          captionLink.setAttribute('href', item.href);
          captionLink.setAttribute('aria-label', item.label);
        }
        if (artifactLink) artifactLink.setAttribute('href', item.href);
      }

      function setTransform(i, animate) {
        track.style.transition = animate ? TRANSITION_ON : 'none';
        track.style.transform = 'translateX(-' + (i * 100) + '%)';
      }

      function goTo(i, animate = true) {
        index = i;
        isTransitioning = animate;
        setTransform(index, animate);
        updateCaption();
      }

      function nextSlide() {
        if (isTransitioning) return;
        goTo(index + 1, true);
      }

      function prevSlide() {
        if (isTransitioning) return;
        goTo(index - 1, true);
      }

      function startAuto() {
        stopAuto();
        if (hero.matches(':hover') || hero.contains(document.activeElement)) return;
        heroTimer = setInterval(nextSlide, 6500);
      }

      function stopAuto() {
        if (heroTimer) {
          clearInterval(heroTimer);
          heroTimer = null;
        }
      }

      function normalizeHeroPosition() {
        if (index === totalReal + 1) {
          goTo(1, false);
        } else if (index === 0) {
          goTo(totalReal, false);
        } else {
          goTo(index, false);
        }

        track.offsetHeight;
        isTransitioning = false;
      }

      track.addEventListener('transitionend', function () {
        isTransitioning = false;

        if (index === totalReal + 1) {
          goTo(1, false);
        } else if (index === 0) {
          goTo(totalReal, false);
        }
      });

      goTo(1, false);
      startAuto();

      hero.addEventListener('mouseenter', stopAuto);
      hero.addEventListener('mouseleave', startAuto);
      hero.addEventListener('focusin', stopAuto);
      hero.addEventListener('focusout', function (event) {
        if (!hero.contains(event.relatedTarget)) startAuto();
      });

      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          stopAuto();
          nextSlide();
          startAuto();
        });
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          stopAuto();
          prevSlide();
          startAuto();
        });
      }

      function heroResume() {
        stopAuto();
        normalizeHeroPosition();
        startAuto();
      }

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          stopAuto();
        } else {
          setTimeout(heroResume, 150);
        }
      });

      window.addEventListener('pageshow', function (e) {
        if (e.persisted) {
          setTimeout(heroResume, 150);
        }
      });

      window.addEventListener('focus', function () {
        setTimeout(heroResume, 150);
      });
    }
  }

  // Subtle, mobile-only indicators follow the existing horizontal archive rail.
  ['archiveRail', 'featuredResearchRail'].forEach((railId) => {
    const rail = document.getElementById(railId);
    const pagination = railId === 'archiveRail'
      ? document.querySelector('.archive-rail-pagination')
      : document.querySelector('.featured-research-pagination');
    if (!rail || !pagination) return;
    const cards = Array.from(rail.querySelectorAll('.archive-card, .selected-work-card'));
    const indicators = cards.map((card, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Show ' + card.querySelector('.archive-card-title, .selected-work-card-title').textContent.trim());
      button.setAttribute('aria-controls', railId);
      button.setAttribute('aria-pressed', String(index === 0));
      button.addEventListener('click', () => {
        rail.scrollTo({
          left: card.offsetLeft - cards[0].offsetLeft,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        });
      });
      pagination.appendChild(button);
      return button;
    });
    const updateIndicators = () => {
      const viewport = rail.getBoundingClientRect();
      const center = viewport.left + viewport.width / 2;
      let nearest = 0;
      let distance = Infinity;
      cards.forEach((card, index) => {
        const bounds = card.getBoundingClientRect();
        const nextDistance = Math.abs(bounds.left + bounds.width / 2 - center);
        if (nextDistance < distance) { nearest = index; distance = nextDistance; }
      });
      indicators.forEach((button, index) => button.setAttribute('aria-pressed', String(index === nearest)));
    };
    rail.addEventListener('scroll', updateIndicators, { passive: true });
    window.addEventListener('resize', updateIndicators);
    pagination.hidden = false;
    updateIndicators();
  });

  // SCROLL REVEAL
  const revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window && revealItems.length) {
    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.16,
        rootMargin: '0px 0px -8% 0px'
      }
    );

    revealItems.forEach(function (item) {
      io.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }
});