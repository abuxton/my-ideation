// Turns mouse, touch and keys into head movement, asks the C++ in ../core what
// to show, and draws it. The rules for focus, zoom and reach are not in here.
{
  const $ = (id) => document.getElementById(id);
  const bytes = Uint8Array.from(atob(HUD_WASM), (c) => c.charCodeAt(0));
  const hud = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  hud._initialize();

  const view = $("view"), c = view.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const PLACES = STREET.places, street = makeStreet(STREET);
  const me = { ...STREET.start, pitch: 0 };
  const keys = new Set();
  const PAGES = ["Summary", "Times", "Menu", "Route"];
  const font = (size, bold) => `${bold ? 700 : 400} ${size}px B612, Verdana, sans-serif`;
  const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const metres = (d) => (d < 1000 ? `${Math.round(d / 10) * 10 || 5} m` : `${(d / 1000).toFixed(1)} km`);
  const turn = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

  // Real adverts end, so drop the ones that have.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  for (const p of PLACES) {
    [p.east, p.north] = p.at;
    p.ad = p.ads?.find((ad) => !ad.until || ad.until >= today)?.text;
  }
  $("day").selectedIndex = (new Date(today + "T12:00Z").getUTCDay() + 6) % 7;
  KINDS.forEach((k, i) => $("kind").add(new Option(k.name, i)));
  for (const d of [100, 200, 500, 1000, 2000]) {
    const mark = document.createElement("i");
    mark.textContent = d < 1000 ? `${d} m` : `${d / 1000} km`;
    mark.style.bottom = `${(Math.log(d / 100) / Math.log(20)) * 100}%`;
    $("scale").append(mark);
  }

  // The part of the view that is a display, and the pixels the core lays out in.
  let screen, minute, handheld = false, hidden = false, turnTo = null, shown = { focus: -1, page: 0, since: 0 };

  function resize() {
    const box = view.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2);
    const w = box.width, h = box.height;
    view.width = w * ratio;
    view.height = h * ratio;
    const focal = w / 2 / Math.tan((w > h ? 35 : 24) / 57.29578);
    screen = { ratio, focal, w, h, x: 0, y: 0, scale: 1, sw: w, sh: h, line: Math.max(14, Math.min(20, w / 64)) };
    if (handheld) {  // a 2 inch, 240 x 320 screen held up in front of you
      const scale = Math.min((h * 0.86) / 320, (w * 0.7) / 240);
      Object.assign(screen, { scale, sw: 240, sh: 320, x: (w - 240 * scale) / 2, y: (h - 320 * scale) / 2, line: 11.5 });
    }
    hud.screen(screen.sw, screen.sh, 2 * Math.atan((screen.sw * screen.scale) / 2 / focal) * 57.29578, screen.line);
    c.font = font(screen.line * 0.95, true);
    hud.clear();
    for (const p of PLACES) {
      p.spans = hoursOn(p.hours, $("day").selectedIndex);
      const [a = [0, 0], b = [0, 0]] = p.spans || [];
      hud.add(p.east, p.north, p.kind, !!p.spans, !!p.menu, p.spans?.length || 0, ...a, ...b, !!p.ad,
              Math.max(c.measureText(p.name).width, screen.line * 4.6) + (p.ad ? screen.line * 2 : 0));
    }
  }

  // One simple shape per kind, so nothing depends on colour alone.
  const ICONS = [
    (p) => { p.moveTo(-.5, -.8); p.lineTo(-.5, .8); p.moveTo(-.8, -.8); p.lineTo(-.8, -.3); p.lineTo(-.2, -.3); p.lineTo(-.2, -.8); p.moveTo(.5, .8); p.lineTo(.5, -.8); p.quadraticCurveTo(.95, -.3, .5, .1); },
    (p) => { p.moveTo(-.7, -.3); p.lineTo(-.55, .7); p.lineTo(.3, .7); p.lineTo(.45, -.3); p.closePath(); p.moveTo(.42, -.1); p.quadraticCurveTo(1, .1, .36, .4); p.moveTo(-.1, -.55); p.lineTo(-.1, -.85); },
    (p) => { p.rect(-.7, -.3, 1.4, 1.1); p.moveTo(-.35, -.3); p.quadraticCurveTo(-.3, -.9, 0, -.9); p.quadraticCurveTo(.3, -.9, .35, -.3); },
    (p) => { p.moveTo(-.85, -.3); p.lineTo(0, -.85); p.lineTo(.85, -.3); p.closePath(); p.moveTo(-.55, 0); p.lineTo(-.55, .7); p.moveTo(0, 0); p.lineTo(0, .7); p.moveTo(.55, 0); p.lineTo(.55, .7); },
    (p) => { p.moveTo(0, .85); p.lineTo(0, .3); p.moveTo(-.65, .3); p.lineTo(0, -.85); p.lineTo(.65, .3); p.closePath(); },
    (p) => { p.rect(-.6, -.75, 1.2, 1.2); p.moveTo(-.6, 0); p.lineTo(.6, 0); p.moveTo(-.4, .85); p.lineTo(-.2, .45); p.moveTo(.4, .85); p.lineTo(.2, .45); },
    (p) => { p.moveTo(0, -.75); p.lineTo(0, .75); p.moveTo(-.75, 0); p.lineTo(.75, 0); },
  ].map((draw) => { const p = new Path2D(); draw(p); return p; });

  function icon(kind, x, y, r) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.lineWidth = 0.24;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = KINDS[kind].colour;
    c.stroke(ICONS[kind]);
    c.restore();
  }
  function text(words, x, y, size, { bold, colour = "#fff", right, width } = {}) {
    c.font = font(size, bold);
    c.fillStyle = colour;
    c.textAlign = right ? "right" : "left";
    c.fillText(words, x, y, width);
  }
  function box(x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }

  // Adverts are always marked, on the label and on the card.
  function adChip(x, y, size, colour) {
    c.fillStyle = colour;
    box(x, y - size * 1.05, size * 2, size * 1.4, size * 0.3);
    c.fill();
    c.globalCompositeOperation = "source-over";
    text("Ad", x + size * 0.4, y, size, { bold: true, colour: "#141a2c" });
    c.globalCompositeOperation = handheld ? "source-over" : "lighter";
  }

  function drawLabel(l, line) {
    const p = PLACES[l.place], colour = KINDS[p.kind].colour;
    c.globalAlpha = l.glow;
    c.strokeStyle = c.fillStyle = colour;
    if (l.detail === 0) {
      c.beginPath();
      c.arc(l.x, l.y, line * (l.glow > 0.3 ? 0.26 : 0.18), 0, 7);
      c.fill();
      return;
    }
    // A thin line ties the label to the place itself.
    const edge = l.y > l.anchorY ? l.y : l.y + l.h;
    const foot = Math.max(l.x + 6, Math.min(l.x + l.w - 6, l.anchorX));
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(l.anchorX, l.anchorY);
    c.lineTo(foot, edge);
    c.stroke();
    if (handheld) {  // an ordinary screen can draw dark behind the words
      box(l.x, l.y, l.w, l.h, line * 0.4);
      c.fillStyle = "#101626b0";
      c.fill();
      c.fillStyle = colour;
    }
    if (l.detail === 2) {
      box(l.x, l.y, l.w, l.h, line * 0.4);
      c.globalAlpha = l.glow * 0.3;
      c.fill();
      c.globalAlpha = l.glow;
      c.stroke();
      icon(p.kind, l.x + line * 1.05, l.y + l.h / 2, line * 0.6);
      text(p.name, l.x + line * 2, l.y + line * 1.2, line * 0.95, { bold: true });
      text(metres(l.distance) + (l.open ? "" : ", closed"), l.x + line * 2, l.y + line * 2.2, line * 0.78);
      if (p.ad) adChip(l.x + l.w - line * 1.9, l.y + line * 1.15, line * 0.75, colour);
    } else {
      const y = l.y + l.h * 0.66;
      icon(p.kind, l.x + line * 0.7, l.y + l.h / 2, line * 0.5);
      text(p.name, l.x + line * 1.5, y, line * 0.95, { bold: true, colour });
      text(metres(l.distance), l.x + l.w - line * (p.ad ? 2.2 : 0.3), y, line * 0.78, { right: true });
      if (p.ad) adChip(l.x + l.w - line * 1.8, y, line * 0.75, colour);
    }
  }

  function status(p, open) {
    if (!p.spans) return "No opening times listed";
    if (!p.spans.length) return "Closed all day";
    if (open) return `Open until ${clock(p.spans.find(([a, b]) => (b < a ? minute >= a || minute < b : minute >= a && minute < b))[1])}`;
    const next = p.spans.find(([a]) => a > minute);
    return next ? `Closed, opens ${clock(next[0])}` : "Closed for the day";
  }

  function drawCard(k, p, page, line, now) {
    const colour = KINDS[p.kind].colour, left = k.x + line, right = k.x + k.w - line, wide = right - left;
    const grow = still.matches ? 1 : Math.min(1, (now - shown.since) / 180), ease = 1 - (1 - grow) ** 3;
    c.save();
    c.translate(k.anchorX, k.y);
    c.scale(0.85 + 0.15 * ease, 0.85 + 0.15 * ease);
    c.translate(-k.anchorX, -k.y);
    c.globalAlpha = ease;
    c.strokeStyle = c.fillStyle = colour;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(k.anchorX, k.anchorY);
    c.lineTo(Math.max(k.x + 12, Math.min(k.x + k.w - 12, k.anchorX)), k.y);
    c.stroke();
    box(k.x, k.y, k.w, k.h, line * 0.6);
    if (handheld) {
      c.fillStyle = "#101626e6";
      c.fill();
    } else {
      c.globalAlpha = ease * 0.16;
      c.fill();
      c.globalAlpha = ease;
    }
    c.stroke();

    icon(p.kind, left + line * 0.6, k.y + line * 1.35, line * 0.75);
    text(p.name, left + line * 1.8, k.y + line * 1.75, line * 1.2, { bold: true, width: wide - line * 1.8 });
    const y = k.y + line * 3.2;

    if (page === 0) {
      text(`${p.what}, ${metres(k.distance)}`, left, y, line * 0.9, { width: wide });
      text(status(p, k.open), left, y + line * 1.3, line * 0.9, { width: wide });
      if (p.ad) {
        adChip(left, y + line * 2.7, line * 0.8, colour);
        text(p.ad, left + line * 2.1, y + line * 2.7, line * 0.85, { width: wide - line * 2.1 });
      }
    } else if (page === 1) {
      text(status(p, k.open), left, y + line * 0.2, line * 0.95, { bold: true, colour });
      // The day from midnight to midnight, with the open hours lit.
      const bar = y + line * 1.1, x = (m) => left + (wide * m) / 1440;
      c.strokeStyle = colour;
      c.lineWidth = 1;
      c.strokeRect(left, bar, wide, line * 0.8);
      c.fillStyle = colour;
      for (const [a, b] of p.spans.flatMap(([a, b]) => (b < a ? [[0, b], [a, 1440]] : [[a, b]]))) c.fillRect(x(a), bar, x(b) - x(a), line * 0.8);
      c.fillStyle = "#fff";
      c.fillRect(x(minute) - 1.5, bar - line * 0.3, 3, line * 1.4);
      text(p.spans.map((s) => s.map(clock).join(" to ")).join(", "), left, bar + line * 1.9, line * 0.8, { width: wide });
    } else if (page === 2) {
      p.menu.forEach(([dish, price], i) => {
        text(dish, left, y + line * (0.2 + i * 1.25), line * 0.9, { width: wide - line * 3.6 });
        text(price, right, y + line * (0.2 + i * 1.25), line * 0.9, { right: true, bold: true, colour });
      });
    } else {
      const bearing = turn(Math.atan2(p.east - me.east, p.north - me.north) * 57.29578 - me.heading);
      c.save();
      c.translate(left + line * 1.4, y + line * 1);
      c.rotate(bearing / 57.29578);
      c.beginPath();
      for (const [ax, ay] of [[0, -1.3], [0.9, 1], [0, 0.5], [-0.9, 1]]) c.lineTo(ax * line, ay * line);
      c.closePath();
      c.fillStyle = colour;
      c.fill();
      c.restore();
      const minutes = Math.max(1, Math.round(k.distance / 80));
      text(`${minutes} min walk`, left + line * 3.6, y + line * 0.75, line * 1.1, { bold: true });
      text(`${metres(k.distance)} in a straight line`, left + line * 3.6, y + line * 1.95, line * 0.8, { width: wide - line * 3.6 });
    }

    if (page > 0) {
      const pages = [p.spans && 1, p.menu && 2, 3].filter(Boolean);
      let at = left;
      for (const n of pages) {
        text(PAGES[n], at, k.y + k.h - line * 0.7, line * 0.8, { bold: n === page, colour: n === page ? "#fff" : colour });
        at += c.measureText(PAGES[n]).width + line * 1.2;
      }
    }
    c.restore();
  }

  function readLabels() {
    const n = hud.labels(), f = new Float32Array(hud.memory.buffer, hud.out(), n * 11), all = [];
    for (let i = 0; i < n * 11; i += 11) {
      const [place, detail, x, y, w, h, anchorX, anchorY, glow, distance, open] = f.subarray(i, i + 11);
      all.push({ place, detail, x, y, w, h, anchorX, anchorY, glow, distance, open: open > 0 });
    }
    return all;
  }

  let labels = [], focusOpen = false;
  function drawLayer(now) {
    const { line, sw, sh } = screen, focus = hud.focus(), page = hud.page();
    labels = readLabels();
    c.save();
    c.translate(screen.x, screen.y);
    c.scale(screen.scale, screen.scale);
    c.beginPath();
    c.rect(0, 0, sw, sh);
    c.clip();
    // See-through displays can only add light to the world.
    c.globalCompositeOperation = handheld ? "source-over" : "lighter";
    for (const l of labels) drawLabel(l, line);
    c.globalAlpha = 1;

    if (focus !== shown.focus || page !== shown.page) shown = { focus, page, since: now };
    if (focus >= 0) {
      hud.card();
      const [x, y, w, h, anchorX, anchorY, distance, open] = new Float32Array(hud.memory.buffer, hud.out(), 8);
      focusOpen = open > 0;
      drawCard({ x, y, w, h, anchorX, anchorY, distance, open: open > 0 }, PLACES[focus], page, line, now);
    } else if (!hidden) {
      const waiting = hud.candidate();
      c.lineWidth = 1.5;
      c.strokeStyle = "#ffffff80";
      c.beginPath();
      c.arc(sw / 2, sh / 2, line * 0.7, 0, 7);
      c.stroke();
      if (waiting >= 0) {
        c.lineWidth = 3.5;
        c.strokeStyle = KINDS[PLACES[waiting].kind].colour;
        c.beginPath();
        c.arc(sw / 2, sh / 2, line * 0.7, -Math.PI / 2, -Math.PI / 2 + hud.dwell() * Math.PI * 2);
        c.stroke();
      }
    }
    if (hud.more() && !hidden && focus < 0) text(`+${hud.more()} more`, line, sh - line, line * 0.85);
    c.restore();
  }

  function move(seconds) {
    const look = 50 * seconds, step = 7 * seconds;
    const on = (...k) => k.some((x) => keys.has(x));
    if (on("arrowleft")) me.heading -= look;
    if (on("arrowright")) me.heading += look;
    if (on("arrowup")) me.pitch += look * 0.6;
    if (on("arrowdown")) me.pitch -= look * 0.6;
    if (turnTo !== null) {
      const left = turn(turnTo - me.heading), by = left * (still.matches ? 1 : 1 - Math.exp(-seconds * 9));
      me.heading += by;
      me.pitch -= me.pitch * (1 - Math.exp(-seconds * 9));
      if (Math.abs(left - by) < 0.1) turnTo = null;
    }
    me.pitch = Math.max(-25, Math.min(25, me.pitch));
    const ahead = on("w") - on("s"), side = on("d") - on("a"), a = me.heading / 57.29578;
    const e = me.east + (Math.sin(a) * ahead + Math.cos(a) * side) * step;
    const n = me.north + (Math.cos(a) * ahead - Math.sin(a) * side) * step;
    if (street.walkable(e, me.north)) me.east = e;  // one axis at a time slides along walls
    if (street.walkable(me.east, n)) me.north = n;
  }

  let said = "";
  function say() {
    const focus = hud.focus(), page = hud.page();
    const reachTip = " Scroll or slide Reach to see further.";
    const hint = hidden ? "The layer is hidden."
      : focus < 0 ? "Drag to look around. Hold a place in the middle to focus on it." + reachTip
      : page === 0 ? "Click to zoom in." + reachTip
      : page < 3 ? "Click to go further in. Esc goes back." : "Esc goes back.";
    if ($("hint").textContent !== hint) $("hint").textContent = hint;
    $("out").disabled = focus < 0;
    $("in").disabled = focus < 0 && hud.candidate() < 0;
    const words = focus < 0 ? "" : `${PLACES[focus].name}. ${page ? PAGES[page] : status(PLACES[focus], focusOpen)}`;
    if (words !== said) $("spoken").textContent = said = words;
  }

  let last = 0;
  function frame(now) {
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    move(seconds);
    // The layer is told a position that wanders 5 m from the real one.
    const drift = now / 9000, off = $("error").checked ? 5 : 0;
    hud.update(seconds, me.east + Math.sin(drift) * off, me.north + Math.cos(drift) * off, me.heading, me.pitch, minute);

    const { ratio, w, h, focal } = screen;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    street.draw(c, w, h, focal, me, minute, ratio);
    if (handheld) {
      const s = screen, pw = s.sw * s.scale, ph = s.sh * s.scale;
      c.fillStyle = "#1a2032";
      c.beginPath();
      c.roundRect(s.x - 16, s.y - 16, pw + 32, ph + 32, 22);
      c.rect(s.x, s.y, pw, ph);
      c.fill("evenodd");
    } else {
      c.fillStyle = "#0a102466";  // the slight tint of the lens
      c.fillRect(0, 0, w, h);
    }
    drawLayer(now);
    say();
    requestAnimationFrame(frame);
  }

  // Looking around. A click without a drag zooms in, or turns to the label clicked.
  let drag = null;
  view.addEventListener("pointerdown", (e) => {
    view.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    turnTo = null;
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    Object.assign(drag, { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) });
    me.heading -= (dx / screen.focal) * 57.29578;
    me.pitch += (dy / screen.focal) * 57.29578;
  });
  view.addEventListener("pointercancel", () => (drag = null));
  view.addEventListener("pointerup", (e) => {
    const click = drag && drag.moved < 6, r = view.getBoundingClientRect();
    drag = null;
    if (!click) return;
    const x = (e.clientX - r.left - screen.x) / screen.scale, y = (e.clientY - r.top - screen.y) / screen.scale;
    const hit = labels.find((l) => l.detail && l.glow > 0.1 && x > l.x && x < l.x + l.w && y > l.y && y < l.y + l.h);
    if (!hit) return hud.zoomIn();
    const p = PLACES[hit.place];
    turnTo = Math.atan2(p.east - me.east, p.north - me.north) * 57.29578;
    while (hud.focus() >= 0) hud.back();
  });
  const setReach = (r) => { $("reach").value = r; hud.reach(+$("reach").value); };
  view.addEventListener("wheel", (e) => { e.preventDefault(); setReach(+$("reach").value - Math.sign(e.deltaY) * Math.min(0.06, Math.abs(e.deltaY) / 900)); }, { passive: false });
  $("reach").addEventListener("input", (e) => hud.reach(+e.target.value));

  function setHidden(on) {
    hidden = on;
    hud.hide(on);
    $("hide").setAttribute("aria-pressed", on);
  }
  function setHandheld(on) {
    handheld = on;
    $("glasses").setAttribute("aria-pressed", !on);
    $("handheld").setAttribute("aria-pressed", on);
    resize();
  }
  $("in").addEventListener("click", () => hud.zoomIn());
  $("out").addEventListener("click", () => hud.back());
  $("hide").addEventListener("click", () => setHidden(!hidden));
  $("glasses").addEventListener("click", () => setHandheld(false));
  $("handheld").addEventListener("click", () => setHandheld(true));
  $("kind").addEventListener("change", (e) => hud.lookFor(+e.target.value));
  const setTime = () => { minute = +$("time").value; $("clock").textContent = clock(minute); };
  $("day").addEventListener("change", resize);  // new day, new opening times
  $("time").addEventListener("input", setTime);

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") return hud.back();
    if (/^(INPUT|SELECT|BUTTON)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k.startsWith("arrow")) { turnTo = null; e.preventDefault(); }
    if (e.repeat) return;
    if (k === "enter" || k === " ") { hud.zoomIn(); e.preventDefault(); }
    if (k === "h") setHidden(!hidden);
    if (k === "+" || k === "=") setReach(+$("reach").value + 0.1);
    if (k === "-") setReach(+$("reach").value - 0.1);
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => keys.clear());

  setTime();
  hud.reach(+$("reach").value);
  hud.lookFor(+$("kind").value);
  addEventListener("resize", resize);
  document.fonts.ready.then(resize);
  Promise.all([document.fonts.load(font(16)), document.fonts.load(font(16, true))]).then(resize);
  resize();
  requestAnimationFrame(frame);
}
