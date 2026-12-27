"use strict";

/* ==========================================================================
   DWI-INC — small browser demos of ideas from the apps
   [data-demo="bracket"]     a parametric part (SolidWork)
   [data-demo="math-notes"]  calculations with named values (Calcium)
   [data-demo="world-clock"] local times and daylight (Times)
   Everything runs in the visitor's browser. Nothing is stored or sent.
   ========================================================================== */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ------------------------------------------------------------------------
     Parametric bracket: the part is a distance field, so every slider value
     feeds straight into the geometry. It only renders when something changes.
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-demo="bracket"]').forEach(demo => {
    const stage = demo.querySelector(".bracket-stage");
    const inputs = [...demo.querySelectorAll('input[type="range"]')];
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!stage || !gl) { demo.hidden = true; return; }

    const PLATE = 18, CORNER = 12, INSET = 16, BOSS = 22, BORE = 12;
    const defaults = Object.fromEntries(inputs.map(input => [input.name, Number(input.defaultValue)]));
    const size = { ...defaults };

    const vertex = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
    const fragment = `
      precision highp float;
      uniform vec2 uRes;
      uniform float uMm;        // millimetres per pixel
      uniform vec3 uRight, uUp, uDir, uTarget;
      uniform vec4 uSize;       // length, width, boss height, hole diameter
      const float T = ${PLATE.toFixed(1)}, RC = ${CORNER.toFixed(1)}, INSET = ${INSET.toFixed(1)}, RB = ${BOSS.toFixed(1)}, RO = ${BORE.toFixed(1)};

      float plate2(vec2 p) { vec2 q = abs(p) - uSize.xy * 0.5 + RC; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - RC; }
      float hole2(vec2 p) { return length(abs(p) - (uSize.xy * 0.5 - INSET)) - uSize.w * 0.5; }
      float slab(float z, float h) { return max(-z, z - h); }
      float map(vec3 p) {
        float solid = min(max(plate2(p.xy), slab(p.z, T)), max(length(p.xy) - RB, slab(p.z, T + uSize.z)));
        return max(max(solid, -hole2(p.xy)), RO - length(p.xy));
      }
      vec3 normalAt(vec3 p) {
        vec2 e = vec2(0.05, 0.0);
        return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
      }
      // Distance to the nearest edge curve, where two faces of the part meet.
      float edgeAt(vec3 p) {
        float a = abs(plate2(p.xy)), h = abs(hole2(p.xy)), b = abs(length(p.xy) - RB), o = abs(length(p.xy) - RO);
        float bottom = abs(p.z), top = abs(p.z - T), cap = abs(p.z - T - uSize.z);
        float d = min(max(top, a), max(bottom, a));
        d = min(d, min(max(top, h), max(bottom, h)));
        d = min(d, min(max(top, b), max(cap, b)));
        return min(d, min(max(cap, o), max(bottom, o)));
      }
      void main() {
        vec2 px = (gl_FragCoord.xy - uRes * 0.5) * uMm;
        vec3 p = uTarget + uRight * px.x + uUp * px.y - uDir * 260.0;
        float t = 0.0, near = 1e3;
        bool hit = false;
        for (int i = 0; i < 110; i++) {
          float d = map(p + uDir * t);
          near = min(near, d);
          if (d < 0.015) { hit = true; break; }
          t += d;
          if (t > 520.0) break;
        }
        if (!hit) {
          float soft = (1.0 - smoothstep(0.0, uMm * 1.2, near)) * 0.9;
          gl_FragColor = vec4(vec3(0.78, 0.8, 0.84) * soft, soft);
          return;
        }
        vec3 q = p + uDir * t;
        vec3 n = normalAt(q);
        vec3 key = normalize(vec3(0.35, -0.55, 0.9));
        float light = 0.2 + 0.62 * max(dot(n, key), 0.0) + 0.16 * max(dot(n, normalize(uRight + uUp * 0.2)), 0.0);
        float gloss = pow(max(dot(reflect(uDir, n), key), 0.0), 24.0) * 0.16;
        // Soft occlusion where the boss meets the plate and inside the holes.
        float shade = clamp(0.45 + 0.55 * map(q + n * 7.0) / 7.0, 0.0, 1.0);
        vec3 col = (vec3(0.80, 0.82, 0.86) * light + gloss) * mix(0.6, 1.0, shade);
        float line = 1.0 - smoothstep(uMm * 0.7, uMm * 1.9, edgeAt(q));
        col = mix(col, vec3(0.05, 0.055, 0.07), line * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }`;
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { demo.hidden = true; return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniform = Object.fromEntries(["uRes", "uMm", "uRight", "uUp", "uDir", "uTarget", "uSize"].map(name => [name, gl.getUniformLocation(program, name)]));

    const svgNode = (name, attributes = {}) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", name);
      Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
      return node;
    };
    const overlay = svgNode("svg", { "aria-hidden": "true" });
    const marks = Object.fromEntries(["length", "width", "boss", "hole"].map(name => {
      const group = svgNode("g", { "data-dimension": name });
      const path = svgNode("path");
      const text = svgNode("text");
      group.append(path, text);
      overlay.append(group);
      return [name, { group, path, text }];
    }));
    canvas.setAttribute("aria-hidden", "true");
    stage.append(canvas, overlay);

    let yaw = -0.62, pitch = 0.62, width = 1, height = 1, queued = false, active = "";

    const render = () => {
      queued = false;
      // Orthographic camera, as in a CAD window.
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const right = [cy, sy, 0], up = [-sy * sp, cy * sp, cp], dir = [-sy * cp, cy * cp, -sp];
      const target = [0, 0, PLATE / 2 + size.boss * 0.32];
      const scale = Math.min(width / 215, height / 172); // pixels per millimetre
      const dpr = canvas.width / width;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform.uRes, canvas.width, canvas.height);
      gl.uniform1f(uniform.uMm, 1 / (scale * dpr));
      gl.uniform3fv(uniform.uRight, right);
      gl.uniform3fv(uniform.uUp, up);
      gl.uniform3fv(uniform.uDir, dir);
      gl.uniform3fv(uniform.uTarget, target);
      gl.uniform4f(uniform.uSize, size.length, size.width, size.boss, size.hole);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Dimension lines, projected with the same camera.
      const project = point => {
        const p = point.map((value, i) => value - target[i]);
        const dot = axis => p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2];
        return [width / 2 + dot(right) * scale, height / 2 - dot(up) * scale];
      };
      const line = points => points.map((point, i) => `${i ? "L" : "M"}${project(point).map(v => v.toFixed(1)).join(" ")}`).join("");
      const label = (mark, point, content, dx = 0, dy = 0, anchor = "middle") => {
        const [x, y] = project(point);
        mark.text.setAttribute("x", (x + dx).toFixed(1));
        mark.text.setAttribute("y", (y + dy).toFixed(1));
        mark.text.setAttribute("text-anchor", anchor);
        mark.text.textContent = content;
      };
      const L = size.length / 2, W = size.width / 2;
      const sideY = dir[1] > 0 ? -1 : 1, sideX = dir[0] > 0 ? -1 : 1;
      const y1 = sideY * (W + 3), y2 = sideY * (W + 15), x1 = sideX * (L + 3), x2 = sideX * (L + 15);
      marks.length.path.setAttribute("d", line([[-L, y1, 0], [-L, y2 + sideY * 3, 0]]) + line([[L, y1, 0], [L, y2 + sideY * 3, 0]]) + line([[-L, y2, 0], [L, y2, 0]]));
      label(marks.length, [0, y2, 0], `${size.length}`, -8 * Math.sign(sideX || 1), 20);
      marks.width.path.setAttribute("d", line([[x1, -W, 0], [x2 + sideX * 3, -W, 0]]) + line([[x1, W, 0], [x2 + sideX * 3, W, 0]]) + line([[x2, -W, 0], [x2, W, 0]]));
      label(marks.width, [x2, 0, 0], `${size.width}`, project([x2, 0, 0])[0] > width / 2 ? 14 : -14, 18);
      const bx = -right[0] * (BOSS + 12), by = -right[1] * (BOSS + 12);
      const ex = -right[0] * (BOSS + 2), ey = -right[1] * (BOSS + 2), topZ = PLATE + size.boss;
      marks.boss.path.setAttribute("d", line([[ex, ey, topZ], [bx * 1.08, by * 1.08, topZ]]) + line([[ex, ey, PLATE], [bx * 1.08, by * 1.08, PLATE]]) + line([[bx, by, PLATE], [bx, by, topZ]]));
      label(marks.boss, [bx, by, PLATE + size.boss / 2], `${size.boss}`, -10, 5, "end");
      // Leader to the hole on the right-hand side of the view.
      const holes = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * (L - INSET), b * (W - INSET), PLATE]);
      const pick = holes.sort((a, b) => project(b)[0] - project(a)[0])[0];
      const [hx, hy] = project(pick);
      const tipX = Math.min(hx + 34, width - 74), tipY = Math.max(24, hy - 58);
      marks.hole.path.setAttribute("d", `M${hx.toFixed(1)} ${hy.toFixed(1)}L${tipX.toFixed(1)} ${tipY.toFixed(1)}h14`);
      marks.hole.text.setAttribute("x", (tipX + 20).toFixed(1));
      marks.hole.text.setAttribute("y", (tipY + 5).toFixed(1));
      marks.hole.text.setAttribute("text-anchor", "start");
      marks.hole.text.textContent = `4× Ø${size.hole}`;
      Object.entries(marks).forEach(([name, mark]) => mark.group.classList.toggle("is-active", name === active));
    };
    const request = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };

    const volume = demo.querySelector("[data-volume]"), mass = demo.querySelector("[data-mass]");
    const sync = () => {
      inputs.forEach(input => {
        input.value = size[input.name];
        input.style.setProperty("--fill", `${(input.value - input.min) / (input.max - input.min) * 100}%`);
        input.setAttribute("aria-valuetext", `${Math.round(size[input.name])} millimetres`);
        const output = demo.querySelector(`output[for="${input.id}"]`);
        if (output) output.textContent = `${Math.round(size[input.name])} mm`;
      });
      const circle = radius => Math.PI * radius * radius;
      const plate = size.length * size.width - (4 - Math.PI) * CORNER * CORNER - 4 * circle(size.hole / 2) - circle(BORE);
      const cm3 = (plate * PLATE + (circle(BOSS) - circle(BORE)) * size.boss) / 1000;
      if (volume) volume.textContent = `${cm3.toFixed(1)} cm³`;
      if (mass) mass.textContent = `${Math.round(cm3 * 2.7)} g`;
      request();
    };

    let intro = 0;
    inputs.forEach(input => {
      const focus = () => { active = input.name; request(); };
      const blur = () => { active = ""; request(); };
      input.addEventListener("input", () => {
        cancelAnimationFrame(intro);
        size[input.name] = Number(input.value);
        active = input.name;
        sync();
      });
      input.addEventListener("focus", focus);
      input.addEventListener("blur", blur);
      input.closest("label, .bracket-control")?.addEventListener("pointerenter", focus);
      input.closest("label, .bracket-control")?.addEventListener("pointerleave", () => { if (document.activeElement !== input) blur(); });
    });
    demo.querySelector("[data-reset]")?.addEventListener("click", () => {
      cancelAnimationFrame(intro);
      Object.assign(size, defaults);
      yaw = -0.62; pitch = 0.62; active = "";
      sync();
    });

    let drag = null;
    stage.addEventListener("pointerdown", event => {
      drag = { x: event.clientX, y: event.clientY, yaw, pitch };
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("is-dragging");
    });
    stage.addEventListener("pointermove", event => {
      if (!drag) return;
      yaw = drag.yaw - (event.clientX - drag.x) * 0.008;
      pitch = clamp(drag.pitch + (event.clientY - drag.y) * 0.006, 0.12, 1.45);
      request();
    });
    const release = () => { drag = null; stage.classList.remove("is-dragging"); };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width; height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      overlay.setAttribute("viewBox", `0 0 ${width} ${height}`);
      request();
    };
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
    else window.addEventListener("resize", resize);
    resize();
    sync();

    // Show once, on first view, what the sliders do.
    if (!reduceMotion && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = now => {
          const t = clamp((now - start) / 1500, 0, 1), eased = 1 - Math.pow(1 - t, 3);
          active = t < 1 ? "boss" : "";
          size.boss = Math.round(12 + (defaults.boss - 12) * eased);
          sync();
          if (t < 1) intro = requestAnimationFrame(step);
        };
        intro = requestAnimationFrame(step);
      }, { threshold: 0.45 });
      observer.observe(stage);
    }
  });

  /* ------------------------------------------------------------------------
     Math notes: one calculation per line, with values you can name and reuse.
     A small parser, so typed text is never executed as code.
     ------------------------------------------------------------------------ */
  function evaluate(source, names) {
    const tokens = source.match(/\d+(?:\.\d+)?|\.\d+|\p{L}[\p{L}\p{N}_]*|[-+*/^()×÷−%]|\S/gu) || [];
    let index = 0;
    const peek = () => tokens[index];
    const take = token => { if (peek() === token) { index++; return true; } return false; };
    const primary = () => {
      const token = tokens[index++];
      if (token === undefined) throw new Error("incomplete");
      if (token === "(") {
        const value = sum();
        if (!take(")")) throw new Error("missing )");
        return value;
      }
      if (/^[\d.]/.test(token) && !Number.isNaN(Number(token))) return Number(token);
      if (token.toLowerCase() === "sqrt" && take("(")) {
        const value = sum();
        if (!take(")")) throw new Error("missing )");
        return Math.sqrt(value);
      }
      if (/^\p{L}/u.test(token)) {
        if (names.has(token.toLowerCase())) return names.get(token.toLowerCase());
        throw new Error(`no value for “${token}”`);
      }
      throw new Error(`can’t read “${token}”`);
    };
    const percent = () => { let value = primary(); while (take("%")) value /= 100; return value; };
    const unary = () => {
      if (take("-") || take("−")) return -unary();
      if (take("+")) return unary();
      const value = percent();
      return take("^") ? Math.pow(value, unary()) : value;
    };
    const product = () => {
      let value = unary();
      for (;;) {
        if (take("*") || take("×")) value *= unary();
        else if (take("/") || take("÷")) value /= unary();
        else return value;
      }
    };
    const sum = () => {
      let value = product();
      for (;;) {
        if (take("+")) value += product();
        else if (take("-") || take("−")) value -= product();
        else return value;
      }
    };
    const value = sum();
    if (index < tokens.length) throw new Error(`can’t read “${tokens[index]}”`);
    if (!Number.isFinite(value)) throw new Error("not a number");
    return value;
  }

  document.querySelectorAll('[data-demo="math-notes"]').forEach(demo => {
    const input = demo.querySelector("textarea");
    const results = demo.querySelector(".notes-results");
    if (!input || !results) return;
    const format = new Intl.NumberFormat("en", { maximumFractionDigits: 4 });
    const update = () => {
      const names = new Map([["pi", Math.PI]]);
      const lines = input.value.split("\n");
      const caretLine = document.activeElement === input ? input.value.slice(0, input.selectionStart).split("\n").length - 1 : -1;
      results.replaceChildren(...lines.map((line, number) => {
        const row = document.createElement("span");
        const text = line.split("#")[0].trim();
        if (text) {
          try {
            const assignment = text.match(/^(\p{L}[\p{L}\p{N}_]*)\s*=\s*(.*)$/u);
            const value = evaluate(assignment ? assignment[2] : text, names);
            if (assignment) names.set(assignment[1].toLowerCase(), value);
            row.textContent = format.format(value);
          } catch (error) {
            // Stay quiet about the line that is still being typed.
            row.textContent = number === caretLine ? "…" : error.message;
            row.className = "is-note";
          }
        }
        return row;
      }));
      input.rows = Math.max(6, lines.length);
    };
    input.addEventListener("input", update);
    input.addEventListener("blur", update);
    update();
  });

  /* ------------------------------------------------------------------------
     World clock: local time and daylight, calculated from date and position.
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-demo="world-clock"]').forEach(demo => {
    const rows = [...demo.querySelectorAll("[data-zone]")].map(element => {
      const bar = document.createElement("span");
      bar.className = "clock-day";
      bar.setAttribute("aria-hidden", "true");
      const sun = document.createElement("i"), now = document.createElement("b");
      bar.append(sun, now);
      element.append(bar);
      return {
        element, sun, now, zone: element.dataset.zone,
        lat: Number(element.dataset.lat), lon: Number(element.dataset.lon),
        time: element.querySelector("time"), state: element.querySelector(".clock-state")
      };
    });
    if (!rows.length) return;

    const parts = (date, zone) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).formatToParts(date).map(part => [part.type, part.value]));

    const update = () => {
      const date = new Date();
      const dayOfYear = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5;
      const angle = 2 * Math.PI * (dayOfYear - 81) / 364;
      const equation = 9.87 * Math.sin(2 * angle) - 7.53 * Math.cos(angle) - 1.5 * Math.sin(angle); // minutes
      const tilt = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + dayOfYear) / 365);
      rows.forEach(row => {
        const p = parts(date, row.zone);
        const minutes = Number(p.hour) * 60 + Number(p.minute) + Number(p.second) / 60;
        const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
        const offset = Math.round((wall - date.getTime()) / 60000); // minutes ahead of UTC
        const lat = row.lat * Math.PI / 180;
        const cosine = (Math.sin(-0.833 * Math.PI / 180) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt));
        const half = Math.acos(clamp(cosine, -1, 1)) * 180 / Math.PI * 4; // minutes from noon to sunset
        const noon = 720 - 4 * row.lon - equation + offset;
        const rise = noon - half, set = noon + half;
        const isDay = minutes > rise && minutes < set;
        row.time.textContent = `${p.hour}:${p.minute}`;
        row.time.dateTime = `${p.hour}:${p.minute}`;
        const clock = value => { const m = Math.round((value + 1440) % 1440); return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
        row.state.textContent = isDay ? `${p.weekday}, sunset ${clock(set)}` : `${p.weekday}, sunrise ${clock(rise)}`;
        row.element.classList.toggle("is-day", isDay);
        row.sun.style.left = `${clamp(rise / 14.4, 0, 100)}%`;
        row.sun.style.right = `${clamp(100 - set / 14.4, 0, 100)}%`;
        row.now.style.left = `${minutes / 14.4}%`;
      });
    };
    update();
    setInterval(() => { if (!document.hidden) update(); }, 5000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
  });
})();
