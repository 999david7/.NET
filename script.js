"use strict";

/* ==========================================================================
   DWI-INC — shared site script
   Navigation, page transitions, scroll reveals, 3D tilt, and the WebGL
   particle scene that morphs between shapes as you scroll.
   Everything degrades gracefully: without JavaScript or WebGL the pages
   stay fully readable and every link and download keeps working.
   ========================================================================== */

window.__dwiFx = true;

// Run once the first-visit intro (home page) has finished, or right away.
function whenReady(callback) {
  if (!document.documentElement.classList.contains("show-intro")) { callback(); return; }
  let done = false;
  const run = () => { if (!done) { done = true; callback(); } };
  document.addEventListener("dwi:intro-done", run, { once: true });
  setTimeout(run, 5000);
}

const root = document.documentElement;
root.classList.add("js");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const base = document.querySelector('link[href$="styles.css"]')?.getAttribute("href").replace("styles.css", "") || "";

/* --------------------------------------------------------------------------
   Mobile menu
   -------------------------------------------------------------------------- */
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#main-nav");

function closeMenu() {
  if (!menuButton || !navigation) return;
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", root.lang === "de" ? "Menü öffnen" : "Open navigation");
  navigation.classList.remove("open");
}

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    navigation.classList.toggle("open", !isOpen);
  });
  navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
  document.addEventListener("click", event => {
    if (navigation.classList.contains("open") && !event.target.closest(".site-header")) closeMenu();
  });
}

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Use original product artwork when present; otherwise keep the fallback mark.
document.querySelectorAll("img[data-logo]").forEach(img => {
  function loaded() { if (img.naturalWidth > 0) img.classList.add("is-loaded"); }
  if (img.complete) loaded();
  else img.addEventListener("load", loaded, { once: true });
});

/* --------------------------------------------------------------------------
   Active tab: mark in-page sections (Open Source / About / Contact)
   -------------------------------------------------------------------------- */
(() => {
  if (!navigation) return;
  const links = [...navigation.querySelectorAll("a")];
  const here = location.pathname.split("/").pop() || "index.html";
  const isHome = here === "index.html" || here === "";
  if (!isHome) return;
  const sectionLinks = links
    .map(link => ({ link, id: (link.getAttribute("href").split("#")[1] || "") }))
    .filter(item => item.id && document.getElementById(item.id));
  if (!sectionLinks.length || !("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const item = sectionLinks.find(candidate => candidate.id === entry.target.id);
      if (!item) return;
      if (entry.isIntersecting) {
        sectionLinks.forEach(other => other.link.removeAttribute("aria-current"));
        item.link.setAttribute("aria-current", "true");
      } else if (item.link.getAttribute("aria-current") === "true") {
        item.link.removeAttribute("aria-current");
      }
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  sectionLinks.forEach(item => observer.observe(document.getElementById(item.id)));
})();

/* --------------------------------------------------------------------------
   Chrome: scroll progress, header state, nav hover indicator, cursor glow
   -------------------------------------------------------------------------- */
const header = document.querySelector(".site-header");
const progress = document.createElement("div");
progress.className = "scroll-progress";
progress.setAttribute("aria-hidden", "true");
document.body.prepend(progress);

let lastScroll = window.scrollY;
function onScrollChrome() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
  if (header) {
    header.classList.toggle("is-scrolled", y > 20);
    const menuOpen = navigation?.classList.contains("open");
    header.classList.toggle("is-hidden", !menuOpen && y > 400 && y > lastScroll + 4);
    if (y < lastScroll - 4) header.classList.remove("is-hidden");
  }
  lastScroll = y;
}
window.addEventListener("scroll", onScrollChrome, { passive: true });
onScrollChrome();

if (navigation && finePointer) {
  const indicator = document.createElement("span");
  indicator.className = "nav-indicator";
  indicator.setAttribute("aria-hidden", "true");
  navigation.prepend(indicator);
  navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("mouseenter", () => {
      indicator.style.width = `${link.offsetWidth}px`;
      indicator.style.transform = `translateX(${link.offsetLeft}px)`;
    });
  });
}

if (finePointer && !reduceMotion) {
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.prepend(glow);
  let gx = -999, gy = -999, tx = -999, ty = -999, running = false;
  const follow = () => {
    gx += (tx - gx) * 0.12;
    gy += (ty - gy) * 0.12;
    glow.style.setProperty("--cx", `${gx}px`);
    glow.style.setProperty("--cy", `${gy}px`);
    if (Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5) requestAnimationFrame(follow);
    else running = false;
  };
  window.addEventListener("pointermove", event => {
    tx = event.clientX; ty = event.clientY;
    if (gx === -999) { gx = tx; gy = ty; }
    if (!running) { running = true; requestAnimationFrame(follow); }
  }, { passive: true });
}

/* --------------------------------------------------------------------------
   Page transitions
   Browsers with cross-document view transitions use the CSS in styles.css.
   Others get a curtain wipe on the way out and a fade on the way in.
   -------------------------------------------------------------------------- */
(() => {
  const nativeTransitions = "PageRevealEvent" in window && CSS.supports?.("selector(::view-transition)");
  if (nativeTransitions || reduceMotion) return;
  const curtain = document.createElement("div");
  curtain.className = "page-curtain";
  curtain.setAttribute("aria-hidden", "true");
  curtain.innerHTML = `<img src="${base}Logo.png" alt="">`;
  document.body.append(curtain);

  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (!/\.html?$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname) return; // in-page anchors scroll normally
    event.preventDefault();
    try { sessionStorage.setItem("dwi-nav", "1"); } catch { /* private mode */ }
    curtain.classList.add("is-leaving");
    setTimeout(() => { location.href = url.href; }, 520);
  });

  window.addEventListener("pageshow", event => {
    if (event.persisted) curtain.classList.remove("is-leaving");
  });
})();

/* --------------------------------------------------------------------------
   Split headlines into words for the 3D word reveal
   -------------------------------------------------------------------------- */
let wordIndex = 0;
function splitWords(element) {
  const walk = node => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/);
        const fragment = document.createDocumentFragment();
        parts.forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { fragment.append(document.createTextNode(part)); return; }
          const outer = document.createElement("span");
          outer.className = "split-word";
          const inner = document.createElement("span");
          inner.style.setProperty("--i", wordIndex++);
          inner.textContent = part;
          outer.append(inner);
          fragment.append(outer);
        });
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE && !child.classList.contains("split-word")) {
        if (child.matches(".headline-period, .brand-period, .gradient-text")) {
          // Keep gradient spans intact but animate them as one word.
          const outer = document.createElement("span");
          outer.className = "split-word";
          child.replaceWith(outer);
          const inner = document.createElement("span");
          inner.style.setProperty("--i", wordIndex++);
          inner.append(child);
          outer.append(inner);
        } else {
          walk(child);
        }
      }
    });
  };
  wordIndex = 0;
  walk(element);
  element.classList.add("is-split");
}
document.querySelectorAll("[data-split]").forEach(element => {
  splitWords(element);
  element.setAttribute("data-reveal", "");
  element.style.setProperty("--delay", "0s");
});

/* --------------------------------------------------------------------------
   Scroll reveals — explicit [data-reveal] plus common building blocks
   -------------------------------------------------------------------------- */
(() => {
  const auto = [
    ".section-heading", ".product-card", ".feature", ".release-list", ".other-item",
    ".product-preview figure", ".download-section h2", ".download-lead", ".related-section h2",
    ".catalog-card", ".collection-card", ".catalog-section-heading", ".hardware-card",
    ".legal-content > h2"
  ].join(",");
  document.querySelectorAll(auto).forEach(element => {
    if (element.hasAttribute("data-reveal")) return;
    // Leave what is already on screen alone so nothing flickers on load.
    if (element.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    element.setAttribute("data-reveal", "");
  });

  const items = [...document.querySelectorAll("[data-reveal]")];
  // Stagger siblings that reveal together.
  items.forEach(element => {
    if (element.style.getPropertyValue("--delay")) return;
    const siblings = [...element.parentElement.children].filter(child => child.hasAttribute("data-reveal"));
    const index = siblings.indexOf(element);
    element.style.setProperty("--delay", `${Math.min(index, 6) * 0.08}s`);
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach(element => element.classList.add("is-in"));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  whenReady(() => items.forEach(element => observer.observe(element)));
  // Catalog filtering can un-hide cards that were never observed while hidden.
  document.addEventListener("dwi:catalog-updated", () => items.forEach(element => {
    if (!element.hidden && element.getBoundingClientRect().top < window.innerHeight) element.classList.add("is-in");
  }));
})();

/* --------------------------------------------------------------------------
   3D tilt with moving glare
   -------------------------------------------------------------------------- */
if (finePointer && !reduceMotion) {
  const tiltTargets = ".product-card, .feature, .other-item, .catalog-card, .collection-panel, .principle, .collection-card, [data-tilt]";
  document.querySelectorAll(tiltTargets).forEach(card => {
    card.classList.add("tilt");
    let frame = 0;
    card.addEventListener("pointermove", event => {
      if (event.target.closest("details[open] ul, select, input")) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const strength = Math.max(3, Math.min(10, 2400 / Math.max(rect.width, rect.height)));
        card.classList.add("is-tilting");
        card.style.setProperty("--ry", `${(x - 0.5) * strength}deg`);
        card.style.setProperty("--rx", `${(0.5 - y) * strength}deg`);
        card.style.setProperty("--gx", `${x * 100}%`);
        card.style.setProperty("--gy", `${y * 100}%`);
      });
    });
    card.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      card.classList.remove("is-tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });

  // Magnetic buttons
  document.querySelectorAll("[data-magnetic]").forEach(button => {
    button.classList.add("magnetic");
    button.addEventListener("pointermove", event => {
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      button.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
    });
    button.addEventListener("pointerleave", () => { button.style.transform = ""; });
  });
}

/* --------------------------------------------------------------------------
   Scroll-linked effects: statement word lighting, product preview tilt
   -------------------------------------------------------------------------- */
(() => {
  const statements = [...document.querySelectorAll(".statement-big")];
  statements.forEach(statement => {
    const accents = (statement.dataset.accent || "").split(",").map(word => word.trim().toLowerCase()).filter(Boolean);
    const words = statement.textContent.trim().split(/\s+/);
    statement.innerHTML = words.map(word => {
      const clean = word.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, "");
      return `<span class="w${accents.includes(clean) ? " accent" : ""}">${word}</span>`;
    }).join(" ");
  });
  const previews = [...document.querySelectorAll(".product-preview img")];
  if (!statements.length && !previews.length) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    statements.forEach(statement => {
      const rect = statement.getBoundingClientRect();
      const amount = reduceMotion ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (rect.height + vh * 0.35)));
      const words = statement.querySelectorAll(".w");
      const lit = Math.round(amount * words.length);
      words.forEach((word, index) => word.classList.toggle("lit", index < lit));
    });
    previews.forEach(image => {
      const rect = image.getBoundingClientRect();
      const amount = reduceMotion ? 1 : Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.8)));
      image.style.setProperty("--pv-rx", `${(1 - amount) * 22}deg`);
      image.style.setProperty("--pv-s", (0.9 + amount * 0.1).toFixed(3));
    });
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

/* --------------------------------------------------------------------------
   Count-up numbers
   -------------------------------------------------------------------------- */
(() => {
  const counters = [...document.querySelectorAll("[data-count]")];
  if (!counters.length) return;
  const run = element => {
    const target = Number(element.dataset.count);
    if (reduceMotion) { element.textContent = target; return; }
    const start = performance.now();
    const duration = 1600;
    const step = now => {
      const t = Math.min(1, (now - start) / duration);
      element.textContent = Math.round(target * (1 - Math.pow(1 - t, 4)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!("IntersectionObserver" in window)) { counters.forEach(run); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { run(entry.target); observer.unobserve(entry.target); }
  }), { threshold: 0.6 });
  whenReady(() => counters.forEach(element => observer.observe(element)));
})();

/* --------------------------------------------------------------------------
   WebGL particle scene
   A field of glowing points that morphs between 3D shapes. Sections choose
   the shape with data-scene="mobius|knot|sphere|galaxy|cube|ring|helix|wave"
   plus optional data-scene-x (horizontal offset), data-scene-scale and
   data-scene-alpha.
   -------------------------------------------------------------------------- */
(() => {
  const canvas = document.createElement("canvas");
  canvas.className = "scene";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return;
  document.body.prepend(canvas);

  const mobile = window.innerWidth < 760;
  const COUNT = mobile ? 1500 : 2800;
  const TAU = Math.PI * 2;

  // Deterministic random so shapes are stable between page loads.
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const seeds = new Float32Array(COUNT);
  const r1 = new Float32Array(COUNT), r2 = new Float32Array(COUNT), r3 = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) { seeds[i] = rand(); r1[i] = rand(); r2[i] = rand(); r3[i] = rand(); }

  const rotateX = (x, y, z, a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];

  const generators = {
    // The DWI logo is a twisted band: a Möbius strip reads as the same idea in 3D.
    mobius(i) {
      const u = r1[i] * TAU, v = (r2[i] * 2 - 1) * 0.42;
      const x = (1 + v * Math.cos(u / 2)) * Math.cos(u);
      const y = (1 + v * Math.cos(u / 2)) * Math.sin(u);
      const z = v * Math.sin(u / 2);
      return rotateX(x * 1.15, y * 0.95, z, -1.05);
    },
    knot(i) {
      const t = r1[i] * TAU, p = 2, q = 3;
      const r = Math.cos(q * t) + 2.1;
      const a = r2[i] * TAU, tube = 0.12 * Math.sqrt(r3[i]);
      return [
        (r * Math.cos(p * t)) * 0.4 + Math.cos(a) * tube,
        (r * Math.sin(p * t)) * 0.4 + Math.sin(a) * tube,
        (-Math.sin(q * t)) * 0.4 + Math.cos(a + 1) * tube
      ];
    },
    sphere(i) {
      const y = 1 - 2 * (i + 0.5) / COUNT;
      const r = Math.sqrt(1 - y * y), theta = i * 2.399963;
      const radius = 1.05 + (r3[i] - 0.5) * 0.06;
      return [Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius];
    },
    galaxy(i) {
      const arms = 3, arm = Math.floor(r1[i] * arms);
      const radius = Math.pow(r2[i], 0.7) * 1.7;
      const angle = radius * 2.4 + arm * TAU / arms + (r3[i] - 0.5) * 0.55;
      const spread = (seeds[i] - 0.5) * 0.18 * (1.8 - radius);
      return rotateX(Math.cos(angle) * radius, spread, Math.sin(angle) * radius, 0.5);
    },
    cube(i) {
      const s = 0.85;
      if (r1[i] < 0.62) {
        // edges
        const edge = Math.floor(r2[i] * 12), t = r3[i] * 2 - 1;
        const axis = Math.floor(edge / 4), a = edge % 2 ? s : -s, b = edge % 4 > 1 ? s : -s;
        return axis === 0 ? [t * s, a, b] : axis === 1 ? [a, t * s, b] : [a, b, t * s];
      }
      // faces, sparse grid
      const face = Math.floor(r2[i] * 6), u = Math.round((r3[i] * 2 - 1) * 6) / 6 * s, v = Math.round((seeds[i] * 2 - 1) * 6) / 6 * s;
      const sign = face % 2 ? s : -s, axis = Math.floor(face / 2);
      return axis === 0 ? [sign, u, v] : axis === 1 ? [u, sign, v] : [u, v, sign];
    },
    ring(i) {
      const u = r1[i] * TAU, v = r2[i] * TAU, R = 1.05, r = 0.22 + r3[i] * 0.05;
      return rotateX((R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v), 1.15);
    },
    helix(i) {
      const t = (r1[i] * 2 - 1) * 1.5;
      if (r2[i] < 0.18) {
        const rung = Math.round(t * 8) / 8, k = r3[i] * 2 - 1, a = rung * 4.2;
        return [Math.cos(a) * 0.5 * k, rung, Math.sin(a) * 0.5 * k];
      }
      const phase = r2[i] < 0.59 ? 0 : Math.PI, a = t * 4.2 + phase, jitter = (r3[i] - 0.5) * 0.06;
      return [Math.cos(a) * 0.5 + jitter, t, Math.sin(a) * 0.5 + jitter];
    },
    wave(i) {
      const side = Math.ceil(Math.sqrt(COUNT));
      const gx = (i % side) / side * 2 - 1, gz = Math.floor(i / side) / side * 2 - 1;
      return [gx * 1.9, -0.35, gz * 1.9];
    }
  };

  const shapes = {};
  const getShape = name => {
    if (!generators[name]) name = "mobius";
    if (!shapes[name]) {
      const data = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) data.set(generators[name](i), i * 3);
      shapes[name] = data;
    }
    return shapes[name];
  };

  // Scene settings per page section
  const body = document.body;
  const page = body.dataset.product ? "product" : body.classList.contains("catalog-page") ? "catalog" : "";
  const fallbackConfig = page === "product"
    ? { shape: "ring", x: 0.42, scale: 1.05, alpha: 0.9 }
    : page === "catalog" ? { shape: "galaxy", x: 0.4, scale: 1, alpha: 0.85 }
    : { shape: "sphere", x: 0.45, scale: 0.9, alpha: 0.5 };
  const sceneSections = [...document.querySelectorAll("[data-scene]")];
  const configFor = element => ({
    shape: element.dataset.scene,
    x: Number(element.dataset.sceneX ?? 0.38),
    scale: Number(element.dataset.sceneScale ?? 1),
    alpha: Number(element.dataset.sceneAlpha ?? 1)
  });
  const pickConfig = () => {
    const mid = window.innerHeight * 0.5;
    for (const section of sceneSections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= mid && rect.bottom >= mid) return configFor(section);
    }
    if (sceneSections.length) {
      // Past the last section: keep the last one, dimmed.
      const last = sceneSections[sceneSections.length - 1];
      if (last.getBoundingClientRect().bottom < mid) return { ...configFor(last), alpha: 0.4 };
      return configFor(sceneSections[0]);
    }
    // Pages without scene sections: dim after the first screen so text stays calm.
    return { ...fallbackConfig, alpha: window.scrollY > window.innerHeight * 0.6 ? fallbackConfig.alpha * 0.35 : fallbackConfig.alpha };
  };

  // Shaders
  const vertex = `
    attribute vec3 aPos;
    attribute float aSeed;
    uniform mat3 uRot;
    uniform vec2 uOffset;
    uniform vec2 uMouse;
    uniform float uAspect, uScale, uTime, uSize, uWave, uPush;
    varying float vT;
    varying float vDepth;
    varying float vGlow;
    void main() {
      vec3 p = aPos;
      p.y += uWave * (sin(p.x * 2.6 + uTime * 1.3) * 0.16 + cos(p.z * 3.1 + uTime) * 0.12);
      p += 0.014 * vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.1 + aSeed * 31.0), sin(uTime * 0.9 + aSeed * 23.0));
      p = uRot * p;
      float z = p.z + 3.4;
      vec2 proj = p.xy * (2.5 / z) * uScale;
      proj.x /= uAspect;
      vec2 pos = proj + uOffset;
      // Points flee the cursor and glow as they pass it.
      vec2 diff = pos - uMouse;
      diff.x *= uAspect;
      float dist = length(diff);
      float field = exp(-dist * dist * 9.0) * uPush;
      pos += (diff / max(dist, 0.0001)) * field * vec2(1.0 / uAspect, 1.0) * 0.16;
      vGlow = field;
      gl_Position = vec4(pos, 0.0, 1.0);
      gl_PointSize = uSize * (2.8 / z) * (0.55 + aSeed * 0.9) * (1.0 + field * 0.8);
      vT = clamp(p.x * 0.32 + 0.5 + (aSeed - 0.5) * 0.35, 0.0, 1.0);
      vDepth = clamp((4.6 - z) / 2.4, 0.0, 1.0);
    }`;
  const fragment = `
    precision mediump float;
    varying float vT;
    varying float vDepth;
    varying float vGlow;
    uniform float uAlpha;
    uniform vec3 uC1, uC2, uC3;
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      float r = length(d);
      if (r > 0.5) discard;
      float a = smoothstep(0.5, 0.0, r);
      a *= a;
      vec3 col = mix(uC1, uC2, smoothstep(0.0, 0.55, vT));
      col = mix(col, uC3, smoothstep(0.55, 1.0, vT));
      col = mix(col, vec3(1.0), vGlow * 0.6);
      float k = a * (0.25 + 0.75 * vDepth + vGlow * 1.2) * uAlpha;
      gl_FragColor = vec4(col * k, k);
    }`;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) { canvas.remove(); return; }
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(program);

  const current = new Float32Array(getShape(pickConfig().shape));
  const speed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) speed[i] = 0.025 + r3[i] * 0.045;

  const posBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, current, gl.DYNAMIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

  const seedBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const aSeed = gl.getAttribLocation(program, "aSeed");
  gl.enableVertexAttribArray(aSeed);
  gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 0, 0);

  const u = name => gl.getUniformLocation(program, name);
  const uRot = u("uRot"), uOffset = u("uOffset"), uAspect = u("uAspect"), uScale = u("uScale");
  const uTime = u("uTime"), uSize = u("uSize"), uWave = u("uWave"), uAlpha = u("uAlpha");
  const uMouse = u("uMouse"), uPush = u("uPush");

  // Scene colors follow the page palette (product pages override it in CSS).
  const parseColor = value => {
    const hex = value.trim().replace("#", "");
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    return [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  };
  const styles = getComputedStyle(document.body);
  [["uC1", "--violet", [0.545, 0.424, 1]], ["uC2", "--cyan", [0.243, 0.878, 1]], ["uC3", "--amber", [1, 0.541, 0.298]]]
    .forEach(([name, variable, fallback]) => gl.uniform3fv(u(name), parseColor(styles.getPropertyValue(variable)) || fallback));
  let mouseX = 9, mouseY = 9, push = 0, pushTarget = 0;
  window.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    mouseX = event.clientX / window.innerWidth * 2 - 1;
    mouseY = 1 - event.clientY / window.innerHeight * 2;
    pushTarget = 1;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { pushTarget = 0; });

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);

  let dpr = 1, width = 0, height = 0;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  window.addEventListener("resize", () => { resize(); if (reduceMotion) draw(0); });

  // Animated state
  let target = pickConfig();
  let targetShape = getShape(target.shape);
  const state = { x: target.x, scale: target.scale, alpha: 0, wave: target.shape === "wave" ? 1 : 0 };
  let rotX = 0.25, rotY = 0, rotZ = 0, spin = 0;
  let pointerX = 0, pointerY = 0, smoothPX = 0, smoothPY = 0;
  let scrollVelocity = 0, lastY = window.scrollY;

  window.addEventListener("pointermove", event => {
    pointerX = event.clientX / window.innerWidth - 0.5;
    pointerY = event.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  const refreshTarget = () => {
    const next = pickConfig();
    if (next.shape !== target.shape) targetShape = getShape(next.shape);
    target = next;
    const y = window.scrollY;
    scrollVelocity += (y - lastY) * 0.0006;
    lastY = y;
  };
  window.addEventListener("scroll", refreshTarget, { passive: true });

  const matrix = new Float32Array(9);
  const setRotation = (ax, ay, az) => {
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    // R = Rz * Ry * Rx, column-major
    matrix[0] = cz * cy; matrix[1] = sz * cy; matrix[2] = -sy;
    matrix[3] = cz * sy * sx - sz * cx; matrix[4] = sz * sy * sx + cz * cx; matrix[5] = cy * sx;
    matrix[6] = cz * sy * cx + sz * sx; matrix[7] = sz * sy * cx - cz * sx; matrix[8] = cy * cx;
  };

  function draw(time) {
    const mobileShift = width < 900;
    const offsetX = mobileShift ? 0 : state.x;
    const offsetY = mobileShift ? 0.18 : 0;
    setRotation(rotX + smoothPY * 0.5, rotY + smoothPX * 0.7, rotZ);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix3fv(uRot, false, matrix);
    gl.uniform2f(uOffset, offsetX, offsetY);
    gl.uniform1f(uAspect, width / height);
    gl.uniform1f(uScale, state.scale * (mobileShift ? 0.7 : 1) * Math.min(1.25, Math.max(0.7, height / 900)));
    gl.uniform1f(uTime, time / 1000);
    gl.uniform1f(uSize, (mobile ? 5 : 6.5) * dpr);
    gl.uniform1f(uWave, state.wave);
    gl.uniform1f(uAlpha, state.alpha * (mobileShift ? 0.55 : 1));
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.uniform1f(uPush, push);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }

  if (reduceMotion) {
    current.set(targetShape);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, current);
    state.alpha = target.alpha * 0.8;
    draw(0);
    window.addEventListener("scroll", () => {
      refreshTarget();
      current.set(targetShape);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, current);
      Object.assign(state, { x: target.x, scale: target.scale, alpha: target.alpha * 0.8, wave: target.shape === "wave" ? 1 : 0 });
      draw(0);
    }, { passive: true });
    return;
  }

  let last = performance.now();
  let running = true;
  const frame = now => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const ease = 1 - Math.pow(0.04, dt);

    // Morph each point toward the target shape at its own speed.
    let moving = false;
    for (let i = 0; i < COUNT * 3; i++) {
      const delta = targetShape[i] - current[i];
      if (delta > 0.0005 || delta < -0.0005) {
        current[i] += delta * speed[(i / 3) | 0] * dt * 60;
        moving = true;
      }
    }
    if (moving) {
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, current);
    }

    state.x += (target.x - state.x) * ease * 0.6;
    state.scale += (target.scale - state.scale) * ease * 0.6;
    state.alpha += (target.alpha - state.alpha) * ease * 0.5;
    state.wave += ((target.shape === "wave" ? 1 : 0) - state.wave) * ease * 0.5;
    push += (pushTarget - push) * ease * 0.3;
    smoothPX += (pointerX - smoothPX) * ease * 0.4;
    smoothPY += (pointerY - smoothPY) * ease * 0.4;
    scrollVelocity *= Math.pow(0.05, dt);
    spin += (0.12 + scrollVelocity * 8) * dt;
    rotY = spin;
    rotX = 0.25 + Math.sin(now / 6000) * 0.12;
    rotZ = Math.sin(now / 9000) * 0.08;

    draw(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { running = false; return; }
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });
})();

/* --------------------------------------------------------------------------
   Text decode effect for small labels as they scroll into view
   -------------------------------------------------------------------------- */
(() => {
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*+<>";
  const labels = [...document.querySelectorAll(".section-kicker, .catalog-eyebrow, .product-meta, .collection-num, .show-cat")]
    .filter(element => element.children.length === 0 && element.textContent.trim().length < 60);
  const decode = element => {
    const final = element.textContent;
    element.setAttribute("aria-label", final);
    const start = performance.now();
    const duration = 700 + final.length * 18;
    const frame = now => {
      const t = Math.min(1, (now - start) / duration);
      const settled = Math.floor(t * final.length);
      element.textContent = [...final].map((char, index) => {
        if (index < settled || char === " " || char === "/" || char === "·") return char;
        return glyphs[(Math.random() * glyphs.length) | 0];
      }).join("");
      if (t < 1) requestAnimationFrame(frame);
      else { element.textContent = final; element.removeAttribute("aria-label"); }
    };
    requestAnimationFrame(frame);
  };
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    observer.unobserve(entry.target);
    decode(entry.target);
  }), { threshold: 1 });
  whenReady(() => labels.forEach(label => observer.observe(label)));
})();

/* --------------------------------------------------------------------------
   Cursor ring: grows over anything clickable, shows a label on cards
   -------------------------------------------------------------------------- */
(() => {
  if (!finePointer || reduceMotion) return;
  const ring = document.createElement("div");
  ring.className = "cursor-ring";
  ring.setAttribute("aria-hidden", "true");
  ring.innerHTML = "<span></span>";
  document.body.append(ring);
  const label = ring.firstElementChild;
  let x = -100, y = -100, rx = -100, ry = -100, moving = false;
  const follow = () => {
    rx += (x - rx) * 0.2;
    ry += (y - ry) * 0.2;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    if (Math.abs(x - rx) + Math.abs(y - ry) > 0.3) requestAnimationFrame(follow);
    else moving = false;
  };
  window.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    x = event.clientX; y = event.clientY;
    if (rx === -100) { rx = x; ry = y; }
    ring.classList.add("is-visible");
    const target = event.target.closest?.("[data-cursor], a, button, summary, label, select, input");
    const text = target?.closest("[data-cursor]")?.dataset.cursor || "";
    ring.classList.toggle("is-hover", Boolean(target) && !text);
    ring.classList.toggle("has-label", Boolean(text));
    if (text && label.textContent !== text) label.textContent = text;
    if (!moving) { moving = true; requestAnimationFrame(follow); }
  }, { passive: true });
  document.addEventListener("pointerleave", () => ring.classList.remove("is-visible"));
  window.addEventListener("pointerdown", () => ring.classList.add("is-down"));
  window.addEventListener("pointerup", () => ring.classList.remove("is-down"));
})();
