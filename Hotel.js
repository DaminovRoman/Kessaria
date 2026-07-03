/* ============================================================
   KESSARIA — INTERACTIONS
   Vanilla JS, ES2025+. No dependencies.
   ============================================================ */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     1. PRELOADER
     Trigger: window load (or DOMContentLoaded fallback).
     Duration: 1.4s hold, then 0.8s fade (handled in CSS).
     Purpose: sets an unhurried first impression before content
     is shown; also guarantees hero word-reveal starts in sync.
  ---------------------------------------------------------- */
  const preloader = document.getElementById('preloader');
  const hidePreloader = () => {
    if (!preloader) return;
    preloader.classList.add('is-hidden');
    document.body.style.overflow = '';
  };

  document.body.style.overflow = 'hidden';
  window.addEventListener('load', () => {
    setTimeout(hidePreloader, prefersReducedMotion ? 0 : 1200);
  });
  // Fallback in case 'load' never fires quickly (slow assets)
  setTimeout(hidePreloader, 3200);

  /* ----------------------------------------------------------
     2. HEADER — scroll state + dark-section detection
     Trigger: scroll (rAF-throttled).
     Purpose: header gains a blurred surface after leaving hero,
     and swaps to light text while hovering the dark hero/CTA.
  ---------------------------------------------------------- */
  const header = document.getElementById('header');
  const hero = document.querySelector('.hero');
  const cta = document.querySelector('.cta');
  const dining = document.querySelector('.dining');

  let ticking = false;
  const updateHeader = () => {
    const scrollY = window.scrollY;
    header.classList.toggle('is-scrolled', scrollY > 60);

    // Determine if header currently overlaps a dark section
    const headerRect = header.getBoundingClientRect();
    const probeY = headerRect.bottom;
    let onDark = false;
    for (const section of [hero, dining, cta]) {
      if (!section) continue;
      const r = section.getBoundingClientRect();
      if (probeY >= r.top && probeY <= r.bottom) { onDark = true; break; }
    }
    header.classList.toggle('is-on-dark', onDark);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateHeader);
      ticking = true;
    }
  }, { passive: true });
  updateHeader();

  /* ----------------------------------------------------------
     3. MOBILE MENU
     Trigger: burger click. Duration: 0.7s clip-path (CSS).
     Purpose: fullscreen circular reveal from the burger's corner.
  ---------------------------------------------------------- */
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const mobileMenuClose = document.getElementById('mobileMenuClose');

  const toggleMenu = (open) => {
    const isOpen = open ?? !mobileMenu.classList.contains('is-open');
    mobileMenu.classList.toggle('is-open', isOpen);
    mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    burgerBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  };

  burgerBtn?.addEventListener('click', () => toggleMenu());
  mobileMenuClose?.addEventListener('click', () => toggleMenu(false));
  mobileMenu?.querySelectorAll('.mobile-menu__link, .mobile-menu__footer a').forEach((link) => {
    link.addEventListener('click', () => toggleMenu(false));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) toggleMenu(false);
  });

  /* ----------------------------------------------------------
     4. SCROLL REVEAL
     Trigger: element crosses 15% into viewport.
     Duration: 0.9s per element (CSS), staggered 70ms apart
     within the same parent section for a calm cascade rather
     than a simultaneous pop.
     Easing: cubic-bezier(0.22,1,0.36,1) — "luxury" ease, defined
     once in CSS as --ease-luxury and reused everywhere.
     Purpose: nothing on the page appears until earned by scroll;
     reinforces the "unhurried" brand feeling.
  ---------------------------------------------------------- */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));

  if (prefersReducedMotion) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    // Group by parent to compute stagger index within each visual cluster
    const groups = new Map();
    revealEls.forEach((el) => {
      const parent = el.closest('section') || document.body;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
    });
    groups.forEach((els) => {
      els.forEach((el, i) => {
        el.style.transitionDelay = `${Math.min(i * 70, 420)}ms`;
      });
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ----------------------------------------------------------
     5. SUBTLE PARALLAX
     Trigger: scroll (rAF-throttled), only while element visible.
     Purpose: image panels drift slower than scroll speed,
     reinforcing depth without ever feeling like a "trick."
     Disabled entirely under reduced-motion.
  ---------------------------------------------------------- */
  if (!prefersReducedMotion) {
    const parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));
    let parallaxTicking = false;

    const updateParallax = () => {
      const vh = window.innerHeight;
      parallaxEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > vh) return; // offscreen, skip
        const strength = parseFloat(el.dataset.parallax) || 0.15;
        const centerOffset = (rect.top + rect.height / 2 - vh / 2) * strength;
        el.style.transform = `translateY(${centerOffset.toFixed(1)}px)`;
      });
      parallaxTicking = false;
    };

    window.addEventListener('scroll', () => {
      if (!parallaxTicking) {
        requestAnimationFrame(updateParallax);
        parallaxTicking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', updateParallax);
    updateParallax();
  }

  /* ----------------------------------------------------------
     6. MAGNETIC BUTTONS
     Trigger: mousemove within a padded radius around the button.
     Duration: 0.3s ease-soft return-to-rest on mouseleave.
     Purpose: primary CTAs feel weighted and responsive — a
     small, expensive-feeling detail, desktop only (pointer:fine).
  ---------------------------------------------------------- */
  if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('[data-magnetic]').forEach((btn) => {
      const strength = 0.35;
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const mx = (e.clientX - rect.left - rect.width / 2) * strength;
        const my = (e.clientY - rect.top - rect.height / 2) * strength;
        btn.style.setProperty('--mx', `${mx.toFixed(1)}px`);
        btn.style.setProperty('--my', `${my.toFixed(1)}px`);
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      });
    });
  }

  /* ----------------------------------------------------------
     7. TESTIMONIAL SLIDER
     Trigger: prev/next click, dot click, or 6.5s autoplay.
     Duration: 1.1s cross-fade (CSS --dur-slow).
     Purpose: quiet, single-item carousel — never more than one
     idea on screen at once, consistent with "minimum text."
  ---------------------------------------------------------- */
  const track = document.getElementById('testimonialTrack');
  if (track) {
    const slides = Array.from(track.querySelectorAll('.testimonial'));
    const dotsWrap = document.getElementById('testimonialDots');
    const prevBtn = document.getElementById('testimonialPrev');
    const nextBtn = document.getElementById('testimonialNext');
    let current = 0;
    let autoplayTimer = null;

    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.setAttribute('aria-label', `Отзыв ${i + 1}`);
      dot.addEventListener('click', () => goTo(i, true));
      dotsWrap.appendChild(dot);
    });
    const dots = Array.from(dotsWrap.children);

    function render() {
      slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
    }

    function goTo(i, userInitiated) {
      current = (i + slides.length) % slides.length;
      render();
      if (userInitiated) restartAutoplay();
    }

    function next() { goTo(current + 1); }
    function prev() { goTo(current - 1); }

    function restartAutoplay() {
      if (prefersReducedMotion) return;
      clearInterval(autoplayTimer);
      autoplayTimer = setInterval(next, 13000);
    }

    prevBtn?.addEventListener('click', () => goTo(current - 1, true));
    nextBtn?.addEventListener('click', () => goTo(current + 1, true));

    // Swipe support
    let touchStartX = 0;
    track.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) { dx > 0 ? goTo(current - 1, true) : goTo(current + 1, true); }
    }, { passive: true });

    render();
    restartAutoplay();
  }

  /* ----------------------------------------------------------
     8. BOOKING FORM
     Trigger: submit. Purpose: inline validation + confirmation
     message without a page reload. No backend in this deliverable
     — the note communicates next steps honestly.
  ---------------------------------------------------------- */
  const bookingForm = document.getElementById('bookingForm');
  const formNote = document.getElementById('formNote');

  bookingForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const checkin = document.getElementById('checkin').value;
    const checkout = document.getElementById('checkout').value;

    if (!checkin || !checkout) {
      formNote.textContent = 'Укажите даты заезда и выезда.';
      return;
    }
    if (new Date(checkout) <= new Date(checkin)) {
      formNote.textContent = 'Дата выезда должна быть позже даты заезда.';
      return;
    }
    formNote.textContent = 'Заявка принята — администратор свяжется с вами в течение часа.';
    bookingForm.reset();
  });

  const newsletterForm = document.getElementById('newsletterForm');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = newsletterForm.querySelector('.footer__form-input');
    if (input) {
      input.placeholder = 'Спасибо, вы подписаны';
      input.value = '';
    }
  });

  /* ----------------------------------------------------------
     9. SMOOTH ANCHOR OFFSET
     Purpose: account for fixed header height when jumping to
     in-page anchors so section titles don't sit under the nav.
  ---------------------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (id.length <= 1) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const headerH = header?.offsetHeight ?? 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 12;
      window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  });

})();
