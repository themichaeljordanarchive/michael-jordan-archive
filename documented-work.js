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
    function schedule() {
      window.clearTimeout(timer);
      pause.textContent = playing ? "Pause" : "Play";
      pause.setAttribute("aria-label", playing ? "Pause automatic rotation" : "Start automatic rotation");
      if (playing && !hovering && !focused && !document.hidden && inView) {
        timer = window.setTimeout(() => show(index + 1), 7000);
      }
    }
    function show(next, manual = false) {
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, i) => { slide.hidden = i !== index; });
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
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", () => { if (motion.matches) playing = false; schedule(); });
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
