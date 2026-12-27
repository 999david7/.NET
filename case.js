"use strict";

/* ==========================================================================
   The Bond Case: a CSS 3D suitcase that opens, with gadgets to press.
   Add <div class="case-stage" data-case></div>. On the hardware page
   (data-case="full") visitors can also rotate it and press the gadgets.
   ========================================================================== */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Placeholder gadgets for the concept model.
  const GADGETS = [
    ["Watch", '<circle cx="12" cy="12" r="5.5"/><path d="M9 7 9.6 2.8h4.8L15 7M9 17l.6 4.2h4.8L15 17M12 9.2V12l1.8 1.2"/>'],
    ["Car", '<path d="M3 15.5v-3l2.6-.8L8 8h7l3 3.7 3 .8v3h-2M5 15.5H3M9 15.5h6"/><circle cx="7" cy="15.8" r="1.9"/><circle cx="17" cy="15.8" r="1.9"/>'],
    ["Pen", '<path d="m4 20 1.4-5L16.6 3.8a1.6 1.6 0 0 1 2.3 0l1.3 1.3a1.6 1.6 0 0 1 0 2.3L9 18.6 4 20ZM14 6.5l3.5 3.5"/>'],
    ["Camera", '<path d="M3 8h4l1.6-2.5h6.8L17 8h4v11H3Z"/><circle cx="12" cy="13.2" r="3.4"/>'],
    ["Glasses", '<circle cx="6.8" cy="14" r="3.6"/><circle cx="17.2" cy="14" r="3.6"/><path d="M10.4 13.4a2 2 0 0 1 3.2 0M3.3 13 5 6.5h1.6M20.7 13 19 6.5h-1.6"/>'],
    ["Compass", '<circle cx="12" cy="12" r="8.5"/><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4Z"/>'],
    ["Key", '<circle cx="8" cy="8" r="4.2"/><path d="m11 11 9 9M16.5 16.5l2.3-2.3M19 19l1.8-1.8"/>'],
    ["Card", '<rect x="6" y="3" width="12" height="18" rx="1.8"/><path d="m12 8.2 2.9 3.8-2.9 3.8L9.1 12Z"/>']
  ];
  const icon = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

  document.querySelectorAll("[data-case]").forEach(stage => {
    const full = stage.dataset.case === "full";
    const tag = full ? "button" : "span";
    stage.innerHTML = `
      <div class="case-3d">
        <div class="case-shadow"></div>
        <div class="case-box case-base">
          <i class="f-front"><span class="case-latch"></span><span class="case-handle"></span><span class="case-latch"></span></i>
          <i class="f-back"></i><i class="f-left"></i><i class="f-right"></i><i class="f-bottom"></i>
          <div class="f-top case-tray">${GADGETS.map(([name, paths], index) => `<${tag} class="case-gadget"${full ? ` type="button" data-gadget="${index}" aria-label="${name}"` : ""}>${icon(paths)}</${tag}>`).join("")}</div>
        </div>
        <div class="case-box case-lid">
          <i class="f-front"></i><i class="f-back"></i><i class="f-left"></i><i class="f-right"></i>
          <i class="f-top"><strong>DWI</strong></i>
          <div class="f-bottom"><div class="case-screen"><div class="case-leader"></div><p></p></div></div>
        </div>
      </div>`;
    const box = stage.querySelector(".case-3d");
    const screen = stage.querySelector(".case-screen");
    const message = screen.querySelector("p");
    message.textContent = "Press a gadget";

    const setOpen = open => {
      stage.classList.toggle("is-open", open);
      stage.querySelectorAll("button.case-gadget").forEach(button => { button.disabled = !open; });
      if (toggle) toggle.textContent = open ? "Close the case" : "Open the case";
      if (!open) stop();
    };

    let timer = 0;
    const stop = () => {
      clearTimeout(timer);
      screen.classList.remove("is-playing");
      message.textContent = "Press a gadget";
      stage.querySelectorAll(".case-gadget").forEach(gadget => gadget.classList.remove("is-pressed"));
    };
    const play = index => {
      stop();
      const [name] = GADGETS[index];
      stage.querySelectorAll(".case-gadget")[index].classList.add("is-pressed");
      screen.classList.add("is-playing");
      const count = left => {
        if (left === 0) {
          screen.classList.remove("is-playing");
          message.textContent = `Now playing: the ${name.toLowerCase()} film`;
          return;
        }
        message.textContent = left;
        timer = setTimeout(() => count(left - 1), 800);
      };
      count(3);
    };

    const toggle = full ? document.querySelector("[data-case-toggle]") : null;
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener("click", () => setOpen(!stage.classList.contains("is-open")));
    }

    if (!full) {
      // Teaser: opens by itself once it scrolls into view and presses a gadget.
      if (reduceMotion || !("IntersectionObserver" in window)) { setOpen(true); return; }
      const observer = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        setOpen(true);
        setTimeout(() => play(0), 1900);
      }, { threshold: 0.6 });
      observer.observe(stage);
      return;
    }

    let rx = -26, ry = -24, drag = null;
    const turn = () => { box.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
    turn();
    setOpen(false);
    setTimeout(() => { if (!drag) setOpen(true); }, reduceMotion ? 0 : 900);
    stage.addEventListener("pointerdown", event => { drag = { id: event.pointerId, x: event.clientX, y: event.clientY, rx, ry, moved: false }; });
    stage.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      // Small movements still count as a press on a gadget.
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) { drag.moved = true; stage.setPointerCapture(event.pointerId); box.classList.add("is-dragging"); }
      rx = Math.max(-80, Math.min(10, drag.rx - dy * 0.35));
      ry = drag.ry + dx * 0.45;
      turn();
    });
    const release = () => { drag = null; box.classList.remove("is-dragging"); };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.querySelectorAll("button.case-gadget").forEach(button => button.addEventListener("click", () => play(Number(button.dataset.gadget))));
  });
})();
