"use strict";

/* ==========================================================================
   DWI-INC — home page only
   1. First-visit intro (logo, counter, curtain)
   2. Hero: a polished chrome WebGL ribbon shaped like the DWI logo
   3. Showcase: a pinned 3D cover-flow of every app, driven by scroll
   ========================================================================== */

(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let introDoneAt = 0;

  /* ------------------------------------------------------------------------
     1. Intro
     ------------------------------------------------------------------------ */
  (() => {
    const intro = document.querySelector(".intro");
    const finish = () => {
      introDoneAt = performance.now();
      root.classList.remove("show-intro");
      document.dispatchEvent(new CustomEvent("dwi:intro-done"));
    };
    if (!intro || !root.classList.contains("show-intro")) { finish(); return; }
    const count = intro.querySelector(".intro-count");
    const bar = intro.querySelector(".intro-bar span");
    const start = performance.now();
    const duration = 1500;
    const tick = now => {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      if (count) count.textContent = String(Math.round(eased * 100)).padStart(3, "0");
      if (bar) bar.style.transform = `scaleX(${eased})`;
      if (t < 1) { requestAnimationFrame(tick); return; }
      intro.classList.add("is-leaving");
      setTimeout(finish, 450);
      setTimeout(() => intro.remove(), 1300);
    };
    requestAnimationFrame(tick);
  })();

  /* ------------------------------------------------------------------------
     2. Hero ribbon
     ------------------------------------------------------------------------ */
  (() => {
    const host = document.querySelector("[data-hero-3d]");
    if (!host) return;
    const canvas = document.createElement("canvas");
    canvas.className = "hero-3d-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return;
    host.append(canvas);

    // Geometry: an open, tapered band with a half twist, like the logo mark.
    const SEG_U = 360, SEG_V = 24;
    const surface = (t, v) => {
      const theta = 0.42 + t * (Math.PI * 2 - 0.84);
      const width = 0.5 * Math.pow(Math.sin(Math.PI * t), 0.55);
      const phi = Math.PI * t + Math.PI * 0.5;
      const rx = Math.cos(theta), ry = Math.sin(theta);
      const radius = 1 + 0.06 * Math.sin(t * Math.PI * 3);
      const ox = v * width * Math.cos(phi), oz = v * width * Math.sin(phi);
      return [rx * (radius + ox), ry * (radius + ox), oz];
    };
    const vertices = [], normals = [], params = [], indices = [];
    const e = 0.0005;
    for (let i = 0; i <= SEG_U; i++) {
      const t = i / SEG_U;
      for (let j = 0; j <= SEG_V; j++) {
        const v = j / SEG_V * 2 - 1;
        const p = surface(t, v);
        const pu = surface(Math.min(1, t + e), v), pu0 = surface(Math.max(0, t - e), v);
        const pv = surface(t, Math.min(1, v + e)), pv0 = surface(t, Math.max(-1, v - e));
        const du = [pu[0] - pu0[0], pu[1] - pu0[1], pu[2] - pu0[2]];
        const dv = [pv[0] - pv0[0], pv[1] - pv0[1], pv[2] - pv0[2]];
        let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
        const len = Math.hypot(...n) || 1;
        n = n.map(value => value / len);
        vertices.push(...p);
        normals.push(...n);
        params.push(t, v);
      }
    }
    for (let i = 0; i < SEG_U; i++) {
      for (let j = 0; j < SEG_V; j++) {
        const a = i * (SEG_V + 1) + j, b = a + SEG_V + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }

    const vertex = `
      attribute vec3 aPos;
      attribute vec3 aNormal;
      attribute vec2 aParam;
      uniform mat4 uProj, uView;
      uniform float uTime;
      varying vec3 vNormal, vPos;
      varying vec2 vParam;
      void main() {
        vec3 p = aPos;
        // A slow ripple travels along the band.
        p += aNormal * sin(aParam.x * 18.0 - uTime * 1.6) * 0.012 * (1.0 - abs(aParam.y));
        vec4 view = uView * vec4(p, 1.0);
        vPos = view.xyz;
        vNormal = mat3(uView) * aNormal;
        vParam = aParam;
        gl_Position = uProj * view;
      }`;
    const fragment = `
      precision highp float;
      varying vec3 vNormal, vPos;
      varying vec2 vParam;
      uniform float uTime, uAlpha;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(-vPos);
        if (dot(n, v) < 0.0) n = -n;
        float facing = max(dot(n, v), 0.0);
        float fres = pow(1.0 - facing, 2.2);
        float t = vParam.x;
        // Polished metal lit by a studio: reflect a few soft light boxes.
        vec3 r = reflect(-v, n);
        float sky = smoothstep(-0.35, 0.65, r.y);
        float strip = smoothstep(0.30, 0.38, r.y) * (1.0 - smoothstep(0.52, 0.62, r.y));
        float side = pow(max(r.x, 0.0), 10.0);
        float rim = pow(max(-r.x, 0.0), 14.0);
        vec3 env = vec3(0.035) + vec3(0.32) * sky + vec3(0.95) * strip + vec3(0.7) * side + vec3(0.35) * rim;
        // A faint cool-to-warm tint keeps the chrome from looking flat grey.
        vec3 tint = mix(vec3(0.86, 0.9, 1.0), vec3(1.0, 0.96, 0.9), 0.5 + 0.5 * sin(t * 6.2831 + uTime * 0.2));
        vec3 col = env * tint * mix(0.55, 1.0, fres);
        // Subtle thin-film sheen only at grazing angles.
        vec3 film = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + fres * 0.9 + t * 0.4));
        col += film * pow(fres, 3.0) * 0.12;
        vec3 l1 = normalize(vec3(0.5, 0.8, 0.9));
        col += vec3(pow(max(dot(reflect(-l1, n), v), 0.0), 90.0)) * 0.9;
        col += vec3(0.9) * smoothstep(0.9, 1.0, abs(vParam.y)) * 0.18;
        float alpha = smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.95, t) * uAlpha;
        gl_FragColor = vec4(col * alpha, alpha);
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

    const buffer = (data, name, size) => {
      const handle = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, handle);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    };
    buffer(vertices, "aPos", 3);
    buffer(normals, "aNormal", 3);
    buffer(params, "aParam", 2);
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    const useUint32 = indices.length > 65535 && gl.getExtension("OES_element_index_uint");
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, useUint32 ? new Uint32Array(indices) : new Uint16Array(indices), gl.STATIC_DRAW);
    const indexType = useUint32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;

    const u = name => gl.getUniformLocation(program, name);
    const uProj = u("uProj"), uView = u("uView"), uTime = u("uTime"), uAlpha = u("uAlpha");
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    host.classList.add("is-live");

    // Matrices (column-major)
    const multiply = (a, b) => {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return out;
    };
    const perspective = (fov, aspect, near, far) => {
      const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    };
    const rotX = a => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
    const rotY = a => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
    const rotZ = a => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const translate = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
    const scale = s => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);

    let width = 0, height = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width); height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(host);
    else window.addEventListener("resize", resize);

    // Interaction: follow the pointer, drag to spin with inertia.
    let pointerX = 0, pointerY = 0, smoothX = 0, smoothY = 0;
    let spin = 0, velocity = 0, dragging = false, lastX = 0;
    window.addEventListener("pointermove", event => {
      pointerX = event.clientX / window.innerWidth - 0.5;
      pointerY = event.clientY / window.innerHeight - 0.5;
      if (dragging) {
        velocity = (event.clientX - lastX) * 0.01;
        spin += velocity;
        lastX = event.clientX;
      }
    }, { passive: true });
    host.addEventListener("pointerdown", event => {
      dragging = true; lastX = event.clientX;
      host.setPointerCapture(event.pointerId);
      host.classList.add("is-dragging");
    });
    const release = () => { dragging = false; host.classList.remove("is-dragging"); };
    host.addEventListener("pointerup", release);
    host.addEventListener("pointercancel", release);

    let visible = true, running = false, last = performance.now();
    const draw = now => {
      const time = now / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = 1 - Math.pow(0.02, dt);
      smoothX += (pointerX - smoothX) * k;
      smoothY += (pointerY - smoothY) * k;
      if (!dragging) {
        velocity *= Math.pow(0.15, dt);
        spin += velocity + (reduceMotion ? 0 : dt * 0.18);
      }
      // Entrance: fly in after the intro.
      const since = introDoneAt ? (now - introDoneAt) / 1000 : 0;
      const enter = reduceMotion ? 1 : clamp(since / 1.8, 0, 1);
      const eased = 1 - Math.pow(1 - enter, 4);
      const scrolled = clamp(window.scrollY / window.innerHeight, 0, 1.2);

      const aspect = width / height;
      const proj = perspective(0.62, aspect, 0.1, 50);
      let view = translate(0, 0, -5.6 - scrolled * 1.2 + (1 - eased) * -3);
      view = multiply(view, rotX(-1.05 + smoothY * 0.5 + scrolled * 0.9 + Math.sin(time * 0.4) * 0.06));
      view = multiply(view, rotY(spin + smoothX * 0.9 + (1 - eased) * 2.5));
      view = multiply(view, rotZ(0.35 + Math.sin(time * 0.3) * 0.08));
      view = multiply(view, scale((aspect < 0.9 ? 0.8 : 1) * (0.6 + eased * 0.4)));

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uProj, false, proj);
      gl.uniformMatrix4fv(uView, false, view);
      gl.uniform1f(uTime, reduceMotion ? 0 : time);
      gl.uniform1f(uAlpha, eased * clamp(1.1 - scrolled, 0, 1));
      gl.drawElements(gl.TRIANGLES, indices.length, indexType, 0);
    };
    const loop = now => {
      if (!visible || document.hidden) { running = false; return; }
      draw(now);
      requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (running) return;
      running = true; last = performance.now();
      requestAnimationFrame(loop);
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (visible) startLoop();
      }).observe(host);
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) startLoop(); });
    startLoop();
  })();

  /* ------------------------------------------------------------------------
     3. Showcase cover-flow
     ------------------------------------------------------------------------ */
  (() => {
    const showcase = document.querySelector(".showcase");
    if (!showcase) return;
    const track = showcase.querySelector(".showcase-track");
    const cards = [...track.querySelectorAll(".show-card")];
    const counter = showcase.querySelector(".showcase-current");
    const progressBar = showcase.querySelector(".showcase-progress span");
    const wide = window.matchMedia("(min-width: 900px)");
    let pinned = false, step = 0, cardWidth = 0;

    const measure = () => {
      pinned = wide.matches && !reduceMotion;
      showcase.classList.toggle("is-pinned", pinned);
      showcase.style.setProperty("--count", cards.length);
      track.style.transform = "";
      cards.forEach(card => { card.style.transform = ""; card.style.opacity = ""; });
      if (!pinned) return;
      cardWidth = cards[0].offsetWidth;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      step = cardWidth + gap;
      update();
    };

    const progressNow = () => {
      const rect = showcase.getBoundingClientRect();
      const total = showcase.offsetHeight - window.innerHeight;
      return total > 0 ? clamp(-rect.top / total, 0, 1) : 0;
    };

    let ticking = false;
    function update() {
      ticking = false;
      if (!pinned) return;
      const progress = progressNow();
      const shift = progress * (cards.length - 1) * step;
      const center = window.innerWidth / 2 - cardWidth / 2;
      track.style.transform = `translate3d(${center - shift}px, 0, 0)`;
      let active = 0;
      cards.forEach((card, index) => {
        const d = (index * step - shift) / step;
        const ad = Math.abs(d);
        if (ad < 0.5) active = index;
        const rotate = clamp(d, -2.5, 2.5) * -32;
        const depth = -Math.min(ad, 3) * 170;
        const lift = Math.min(ad, 3) * 18;
        card.style.transform = `translate3d(0, ${lift}px, ${depth}px) rotateY(${rotate}deg)`;
        card.style.opacity = clamp(1.25 - Math.max(0, ad - 1.6) * 0.55, 0, 1);
        card.style.zIndex = String(100 - Math.round(ad * 10));
        card.classList.toggle("is-active", ad < 0.5);
      });
      if (counter) counter.textContent = String(active + 1).padStart(2, "0");
      if (progressBar) progressBar.style.transform = `scaleX(${(active + 1) / cards.length})`;
    }

    window.addEventListener("scroll", () => {
      if (pinned && !ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", measure);
    wide.addEventListener?.("change", measure);

    // Keyboard users: bring a focused card to the center.
    cards.forEach((card, index) => {
      card.addEventListener("focusin", () => {
        if (!pinned || !card.querySelector(":focus-visible")) return;
        const total = showcase.offsetHeight - window.innerHeight;
        const top = showcase.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + total * index / (cards.length - 1), behavior: "instant" });
      });
      // Clicking a side card brings it to the center instead of following its link.
      card.addEventListener("click", event => {
        if (!pinned || card.classList.contains("is-active")) return;
        if (!event.target.closest("a")) return;
        event.preventDefault();
        const total = showcase.offsetHeight - window.innerHeight;
        const top = showcase.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + total * index / (cards.length - 1), behavior: "smooth" });
      });
    });

    if (document.readyState === "complete") measure();
    else window.addEventListener("load", measure);
    measure();
  })();
})();
