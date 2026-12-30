(() => {
  "use strict";
  const carousel = document.querySelector(".dw-carousel");
  if (carousel) {
    const slides = [...carousel.querySelectorAll(".dw-slide")];
    const dots = [...carousel.querySelectorAll("[data-slide]")];
    const pause = carousel.querySelector("[data-pause]");
    const position = carousel.querySelector(".dw-carousel-position");
    const announcement = carousel.querySelector("[data-carousel-announcement]");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let index = 0;
    let playing = !motion.matches;
    let hovering = false;
    let focused = false;
    let inView = true;
    let timer;
    let transition;
    function schedule() {
      window.clearTimeout(timer);
      pause.textContent = playing ? "Pause" : "Play";
      pause.setAttribute("aria-label", playing ? "Pause automatic rotation" : "Start automatic rotation");
      if (playing && !hovering && !focused && !document.hidden && inView) {
        timer = window.setTimeout(() => show(index + 1), 7000);
      }
    }
    function show(next, manual = false) {
      const previous = index;
      const direction = next < previous ? -1 : 1;
      if (transition) transition();
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.hidden = i !== index;
        slide.inert = false;
        slide.removeAttribute("aria-hidden");
      });
      if (previous !== index && !motion.matches && slides[index].animate) {
        const outgoing = slides[previous];
        const incoming = slides[index];
        outgoing.hidden = false;
        outgoing.inert = true;
        outgoing.setAttribute("aria-hidden", "true");
        const timing = { duration: 460, easing: "cubic-bezier(.22,.61,.36,1)" };
        const exit = outgoing.animate([
          { transform: "translateX(0)" },
          { transform: `translateX(${-direction * 100}%)` },
        ], timing);
        const enter = incoming.animate([
          { transform: `translateX(${direction * 100}%)` },
          { transform: "translateX(0)" },
        ], timing);
        const finish = () => {
          exit.onfinish = null;
          exit.cancel();
          enter.cancel();
          outgoing.hidden = true;
          outgoing.inert = false;
          outgoing.removeAttribute("aria-hidden");
          transition = null;
        };
        transition = finish;
        exit.onfinish = finish;
      }
      dots.forEach((dot, i) => { dot.setAttribute("aria-pressed", String(i === index)); });
      position.textContent = `${String(index + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
      if (manual) {
        playing = false;
        announcement.textContent = `Project ${index + 1} of ${slides.length}: ${slides[index].querySelector(".dw-slide-media img").alt}`;
      }
      schedule();
    }
    carousel.querySelector("[data-previous]").addEventListener("click", () => show(index - 1, true));
    carousel.querySelector("[data-next]").addEventListener("click", () => show(index + 1, true));
    dots.forEach((dot, i) => dot.addEventListener("click", () => show(i, true)));
    pause.addEventListener("click", () => { playing = !playing; schedule(); });
    carousel.addEventListener("mouseenter", () => { hovering = true; schedule(); });
    carousel.addEventListener("mouseleave", () => { hovering = false; schedule(); });
    carousel.addEventListener("focusin", () => { focused = true; schedule(); });
    carousel.addEventListener("focusout", () => {
      queueMicrotask(() => { focused = carousel.contains(document.activeElement); schedule(); });
    });
    carousel.addEventListener("keydown", (event) => {
      if (!event.target.closest("button")) return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        show(index + (event.key === "ArrowRight" ? 1 : -1), true);
      }
    });
    // Mobile carousel swipe: preserve vertical page scrolling and desktop behavior.
    const mobileCarousel = window.matchMedia("(max-width: 800px)");
    const slideArea = carousel.querySelector(".dw-slides");
    let touchStart = null;
    let suppressLinkUntil = 0;
    slideArea.addEventListener("touchstart", (event) => {
      if (!mobileCarousel.matches || event.touches.length !== 1) {
        touchStart = null;
        return;
      }
      touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    slideArea.addEventListener("touchend", (event) => {
      if (!touchStart || !mobileCarousel.matches || !event.changedTouches.length) return;
      const deltaX = event.changedTouches[0].clientX - touchStart.x;
      const deltaY = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(deltaX) < 45 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.25) return;
      suppressLinkUntil = Date.now() + 500;
      show(index + (deltaX < 0 ? 1 : -1), true);
    }, { passive: true });
    slideArea.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });
    slideArea.addEventListener("click", (event) => {
      if (event.detail !== 0 && Date.now() < suppressLinkUntil) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", () => { if (motion.matches) { playing = false; if (transition) transition(); } schedule(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; schedule(); }).observe(carousel);
    }
    carousel.querySelector(".dw-carousel-controls").hidden = false;
    schedule();
  }
  const filters = document.querySelector(".dw-filters");
  if (filters) {
    const buttons = [...filters.querySelectorAll("[data-filter]")];
    const projects = [...document.querySelectorAll(".dw-project")];
    const status = document.querySelector("[data-filter-status]");
    buttons.forEach((button) => button.addEventListener("click", () => {
      const category = button.dataset.filter;
      buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      projects.forEach((project) => { project.hidden = category !== "all" && project.dataset.category !== category; });
      const count = projects.filter((project) => !project.hidden).length;
      status.textContent = `${count} research projects shown`;
    }));
    filters.hidden = false;
  }
})();
