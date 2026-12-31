// Turns mouse, touch and keys into head movement, asks the C++ in ../core what
// to show, and draws it. The rules for focus, zoom, range and line of sight
// are not in here.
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

  // Green is in sight, yellow is hidden behind something. Hidden places are also
  // hollow or dashed, so nothing depends on telling the two colours apart.
  const colourOf = (inSight) => (inSight ? "#3dff7a" : "#ffd21f");

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  creditSources(PLACES, today);
  for (const w of street.walls) if (!hud.addWall(...w)) console.warn("Too many walls for the core");
  $("day").selectedIndex = (new Date(today + "T12:00Z").getUTCDay() + 6) % 7;
  KINDS.forEach((k, i) => $("kind").add(new Option(k, i)));
  // The range control runs from 10 m to 6 km, by ratio.
  const toMetres = (t) => (t <= 0 ? 0 : 10 * 600 ** t), toSlider = (d) => Math.log(d / 10) / Math.log(600);
  for (const d of [20, 50, 100, 200, 500, 1000, 2000, 5000]) {
    const mark = document.createElement("i");
    mark.textContent = d < 1000 ? `${d} m` : `${d / 1000} km`;
    mark.style.bottom = `${toSlider(d) * 100}%`;
    $("scale").append(mark);
  }

  // The part of the view that is a display, and the pixels the core lays out in.
  let sources = 255;  // one bit for each source switched on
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
      p.ad = p.advert && (p.advertFrom & sources) === p.advertFrom ? p.advert.text : null;
      p.dishes = p.menuFrom & sources ? p.menu : null;
      // The map placed everything, so its icon only shows when it is the only source.
      const from = SOURCES.filter((s) => s.bit & p.sources & sources);
      p.from = from;
      p.icons = from.length > 1 ? from.filter((s) => s.bit > 1) : from;
      hud.add(p.east, p.north, p.kind, !!p.spans, !!p.dishes, p.spans?.length || 0, ...a, ...b, !!p.ad,
              Math.max(c.measureText(p.name).width, screen.line * 4.6) + (p.ad ? screen.line * 2 : 0) + Math.max(0, p.icons.length - 1) * screen.line * 1.2,
              p.height, p.radius, p.sources);
    }
  }

  // One simple shape per kind of place, shown on its card.
  const ICONS = [
    (p) => { p.moveTo(-.5, -.8); p.lineTo(-.5, .8); p.moveTo(-.8, -.8); p.lineTo(-.8, -.3); p.lineTo(-.2, -.3); p.lineTo(-.2, -.8); p.moveTo(.5, .8); p.lineTo(.5, -.8); p.quadraticCurveTo(.95, -.3, .5, .1); },
    (p) => { p.moveTo(-.7, -.3); p.lineTo(-.55, .7); p.lineTo(.3, .7); p.lineTo(.45, -.3); p.closePath(); p.moveTo(.42, -.1); p.quadraticCurveTo(1, .1, .36, .4); p.moveTo(-.1, -.55); p.lineTo(-.1, -.85); },
    (p) => { p.rect(-.7, -.3, 1.4, 1.1); p.moveTo(-.35, -.3); p.quadraticCurveTo(-.3, -.9, 0, -.9); p.quadraticCurveTo(.3, -.9, .35, -.3); },
    (p) => { p.moveTo(-.85, -.3); p.lineTo(0, -.85); p.lineTo(.85, -.3); p.closePath(); p.moveTo(-.55, 0); p.lineTo(-.55, .7); p.moveTo(0, 0); p.lineTo(0, .7); p.moveTo(.55, 0); p.lineTo(.55, .7); },
    (p) => { p.moveTo(0, .85); p.lineTo(0, .3); p.moveTo(-.65, .3); p.lineTo(0, -.85); p.lineTo(.65, .3); p.closePath(); },
    (p) => { p.rect(-.6, -.75, 1.2, 1.2); p.moveTo(-.6, 0); p.lineTo(.6, 0); p.moveTo(-.4, .85); p.lineTo(-.2, .45); p.moveTo(.4, .85); p.lineTo(.2, .45); },
    (p) => { p.moveTo(0, -.75); p.lineTo(0, .75); p.moveTo(-.75, 0); p.lineTo(.75, 0); },
  ].map((draw) => { const p = new Path2D(); draw(p); return p; });

  for (const s of SOURCES) s.path = new Path2D(s.icon);

  function icon(shape, x, y, r, colour = "#fff") {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.lineWidth = 0.26;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = colour;
    c.stroke(shape);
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
    const p = PLACES[l.place], colour = colourOf(l.inSight), icons = p.icons.length - 1;
    line *= l.size;
    c.globalAlpha = l.glow;
    c.strokeStyle = c.fillStyle = colour;
    if (l.detail === 0) {
      c.beginPath();
      // Text can't shrink far and stay readable. Dots can, so they shrink faster.
      c.arc(l.x, l.y, screen.line * (0.1 + 0.24 * (l.size - 0.7) / 0.3), 0, 7);
      if (l.inSight) return c.fill();
      c.lineWidth = 1.5;
      return c.stroke();
    }
    // A thin line ties the label to the place itself.
    const edge = Math.max(l.y, Math.min(l.y + l.h, l.anchorY));
    const foot = Math.max(l.x, Math.min(l.x + l.w, l.anchorX));
    c.lineWidth = 1.5;
    c.setLineDash(l.inSight ? [] : [5, 4]);
    c.beginPath();
    c.moveTo(l.anchorX, l.anchorY);
    c.lineTo(foot, edge);
    c.stroke();
    c.beginPath();
    c.arc(l.anchorX, l.anchorY, 3, 0, 7);
    c.fill();
    if (handheld) {  // an ordinary screen can draw dark behind the words
      box(l.x, l.y, l.w, l.h, line * 0.4);
      c.fillStyle = "#101626b0";
      c.fill();
      c.fillStyle = colour;
    }
    if (l.detail === 2) {
      box(l.x, l.y, l.w, l.h, line * 0.4);
      c.globalAlpha = l.glow * 0.3;
      if (l.inSight) c.fill();
      c.globalAlpha = l.glow;
      c.stroke();
      const left = l.x + line * (2 + icons * 1.2);
      p.icons.forEach((s, i) => icon(s.path, l.x + line * (1.05 + i * 1.2), l.y + l.h / 2, line * 0.55));
      text(p.name, left, l.y + line * 1.2, line * 0.95, { bold: true });
      text(metres(l.distance) + (l.open ? "" : ", closed"), left, l.y + line * 2.2, line * 0.78);
      if (p.ad) adChip(l.x + l.w - line * 1.9, l.y + line * 1.15, line * 0.75, colour);
    } else {
      const y = l.y + l.h * 0.66;
      p.icons.forEach((s, i) => icon(s.path, l.x + line * (0.7 + i * 1.2), l.y + l.h / 2, line * 0.48));
      text(p.name, l.x + line * (1.5 + icons * 1.2), y, line * 0.95, { bold: true, colour });
      text(metres(l.distance), l.x + l.w - line * (p.ad ? 2.2 : 0.3), y, line * 0.78, { right: true });
      if (p.ad) adChip(l.x + l.w - line * 1.8, y, line * 0.75, colour);
    }
    c.setLineDash([]);
  }

  function status(p, open) {
    if (!p.spans) return "No opening times listed";
    if (!p.spans.length) return "Closed all day";
    if (open) return `Open until ${clock(p.spans.find(([a, b]) => (b < a ? minute >= a || minute < b : minute >= a && minute < b))[1])}`;
    const next = p.spans.find(([a]) => a > minute);
    return next ? `Closed, opens ${clock(next[0])}` : "Closed for the day";
  }

  function drawCard(k, p, page, line, now) {
    const colour = colourOf(k.inSight), left = k.x + line, right = k.x + k.w - line, wide = right - left;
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
    c.lineTo(Math.max(k.x + 12, Math.min(k.x + k.w - 12, k.anchorX)), k.y > k.anchorY ? k.y : k.y + k.h);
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

    icon(ICONS[p.kind], left + line * 0.6, k.y + line * 1.35, line * 0.75);
    text(p.name, left + line * 1.8, k.y + line * 1.75, line * 1.2, { bold: true, width: wide - line * 1.8 });
    const y = k.y + line * 3.2;

    if (page === 0) {
      text(`${p.what}, ${metres(k.distance)}`, left, y, line * 0.9, { width: wide });
      text(status(p, k.open), left, y + line * 1.3, line * 0.9, { width: wide });
      if (p.ad) {
        adChip(left, y + line * 2.7, line * 0.8, colour);
        text(p.ad, left + line * 2.1, y + line * 2.7, line * 0.85, { width: wide - line * 2.1 });
      }
      let at = left;  // where the details came from
      for (const s of p.from) {
        const row = y + line * (p.ad ? 4.1 : 2.7);
        icon(s.path, at + line * 0.45, row - line * 0.28, line * 0.42, colour);
        text(s.name, at + line * 1.15, row, line * 0.75);
        at += c.measureText(s.name).width + line * 1.8;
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
      p.dishes.forEach(([dish, price], i) => {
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
      const pages = [p.spans && 1, p.dishes && 2, 3].filter(Boolean);
      let at = left;
      for (const n of pages) {
        text(PAGES[n], at, k.y + k.h - line * 0.7, line * 0.8, { bold: n === page, colour: n === page ? "#fff" : colour });
        at += c.measureText(PAGES[n]).width + line * 1.2;
      }
    }
    c.restore();
  }

  function readLabels() {
    const n = hud.labels(), f = new Float32Array(hud.memory.buffer, hud.out(), n * 13), all = [];
    for (let i = 0; i < n * 13; i += 13) {
      const [place, detail, x, y, w, h, anchorX, anchorY, glow, size, distance, open, inSight] = f.subarray(i, i + 13);
      all.push({ place, detail, x, y, w, h, anchorX, anchorY, glow, size, distance, open: open > 0, inSight: inSight > 0 });
    }
    return all;
  }

  // The line that sorts places: in sight below it, hidden above it. Zoomed out it
  // gives way to a marker for where the wearer stands and which way they face.
  function drawGuides(cam, at, { line, sw, sh, scale }) {
    const lift = hud.lifted(), focal = screen.focal / scale;
    c.strokeStyle = c.fillStyle = "#fff";
    if (lift < 0.3) {
      const y = sh / 2 + focal * Math.tan(cam.pitch / 57.29578);
      c.globalAlpha = 0.4 * (1 - lift / 0.3);
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(sw, y);
      c.stroke();
    }
    if (lift > 0.2) {
      const a = cam.heading / 57.29578, b = cam.pitch / 57.29578, e = at.east - cam.east, n = at.north - cam.north;
      const ahead = e * Math.sin(a) + n * Math.cos(a), side = e * Math.cos(a) - n * Math.sin(a), up = 1.7 - cam.up;
      const depth = ahead * Math.cos(b) + up * Math.sin(b);
      if (depth > 1) {
        const x = sw / 2 + (focal * side) / depth, y = sh / 2 - (focal * (up * Math.cos(b) - ahead * Math.sin(b))) / depth;
        c.globalAlpha = Math.min(1, (lift - 0.2) * 3) * 0.25;
        c.beginPath();
        c.moveTo(x, y);
        c.arc(x, y, line * 5, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6);
        c.fill();
        c.globalAlpha *= 4;
        c.beginPath();
        for (const [px, py] of [[0, -0.9], [0.65, 0.7], [0, 0.35], [-0.65, 0.7]]) c.lineTo(x + px * line, y + py * line);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  let labels = [], focusOpen = false, focusSeen = false;
  function drawLayer(now, cam, at) {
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
    if (!hidden) drawGuides(cam, at, screen);
    for (const l of labels) drawLabel(l, line);
    c.globalAlpha = 1;

    if (focus !== shown.focus || page !== shown.page) shown = { focus, page, since: now };
    if (focus >= 0) {
      hud.card();
      const [x, y, w, h, anchorX, anchorY, distance, open, inSight] = new Float32Array(hud.memory.buffer, hud.out(), 9);
      focusOpen = open > 0;
      focusSeen = inSight > 0;
      drawCard({ x, y, w, h, anchorX, anchorY, distance, open: open > 0, inSight: inSight > 0 }, PLACES[focus], page, line, now);
    } else if (!hidden && !lifted) {
      const waiting = hud.candidate();
      c.lineWidth = 1.5;
      c.strokeStyle = "#ffffff80";
      c.beginPath();
      c.arc(sw / 2, sh / 2, line * 0.7, 0, 7);
      c.stroke();
      if (waiting >= 0) {
        c.lineWidth = 3.5;
        c.strokeStyle = colourOf(labels.find((l) => l.place === waiting)?.inSight);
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
    const hint = hidden ? "The layer is hidden."
      : lifted ? (focus < 0 ? "Click a place to pick it out." : "Choose Street to go back down and face it.")
      : focus < 0 ? "Drag to look around. Hold a place in the middle to focus on it. Scroll to see further."
      : page === 0 ? "Click to open it."
      : page < 3 ? "Click to go further in. Esc goes back." : "Esc goes back.";
    if ($("say").textContent !== hint) $("say").textContent = hint;
    $("out").disabled = focus < 0;
    $("in").disabled = focus < 0 && hud.candidate() < 0;
    const words = focus < 0 ? "" : `${PLACES[focus].name}. ${focusSeen ? "In sight" : "Hidden"}. ${page ? PAGES[page] : status(PLACES[focus], focusOpen)}`;
    if (words !== said) $("spoken").textContent = said = words;
  }

  let last = 0;
  function frame(now) {
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    move(seconds);
    // The layer is told a position that wanders 5 m from the real one.
    const drift = now / 9000, off = $("error").checked ? 5 : 0;
    const wrong = { east: Math.sin(drift) * off, north: Math.cos(drift) * off };
    const at = { east: me.east + wrong.east, north: me.north + wrong.north };
    hud.update(seconds, at.east, at.north, me.heading, me.pitch, minute);
    hud.camera();
    const [east, north, up, heading, pitch] = new Float32Array(hud.memory.buffer, hud.out(), 5);
    const cam = { east, north, up, heading, pitch }, down = 1 - hud.lifted();
    // At street level you see the world from where you really are. From above you
    // see the map, and the error moves the marker for you instead.
    const eye = { ...cam, east: east - wrong.east * down, north: north - wrong.north * down };

    const { ratio, w, h, focal } = screen;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    street.draw(c, w, h, focal, eye, minute, ratio);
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
    drawLayer(now, cam, at);
    say();
    requestAnimationFrame(frame);
  }

  // Looking around. A click without a drag opens the place in focus, or picks the
  // one clicked and, on the street, turns to it.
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
    if (!lifted) me.pitch += (dy / screen.focal) * 57.29578;
  });
  view.addEventListener("pointercancel", () => (drag = null));
  view.addEventListener("pointerup", (e) => {
    const click = drag && drag.moved < 6, r = view.getBoundingClientRect();
    drag = null;
    if (!click) return;
    const x = (e.clientX - r.left - screen.x) / screen.scale, y = (e.clientY - r.top - screen.y) / screen.scale;
    const hit = labels.find((l) => l.detail && l.glow > 0.1 && x > l.x && x < l.x + l.w && y > l.y && y < l.y + l.h) ||
      labels.find((l) => !l.detail && l.glow > 0.1 && Math.hypot(x - l.x, y - l.y) < 12 / screen.scale);
    if (!hit) return hud.zoomIn();
    hud.pick(hit.place);
    if (!lifted) face(hit.place);
  });
  function face(place) {
    const p = PLACES[place];
    turnTo = Math.atan2(p.east - me.east, p.north - me.north) * 57.29578;
  }

  // Zooming out to look from above, and back down to face what was picked there.
  let lifted = 0;
  function setLift(l) {
    if (lifted && !l && hud.focus() >= 0) face(hud.focus());
    lifted = l;
    hud.lift(l);
    for (const b of $("views").children) b.setAttribute("aria-pressed", +b.dataset.lift === l);
  }
  $("views").addEventListener("click", (e) => e.target.dataset.lift && setLift(+e.target.dataset.lift));

  // Sources that can be switched off.
  for (const s of SOURCES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "source";
    b.title = s.about;
    b.innerHTML = `<svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><path d="${s.icon}"/></svg>${s.name}`;
    b.setAttribute("aria-pressed", true);
    b.addEventListener("click", () => {
      sources ^= s.bit;
      b.setAttribute("aria-pressed", (sources & s.bit) > 0);
      hud.useSources(sources);
      resize();
    });
    $("sources").append(b);
  }

  function setRange(near, far, moved) {
    const gap = 0.1;
    near = Math.max(0, Math.min(1 - gap, near));
    far = Math.max(gap, Math.min(1, far));
    if (far - near < gap) moved === "near" ? (far = near + gap) : (near = far - gap);
    $("nearest").value = near;
    $("farthest").value = far;
    $("nearest").setAttribute("aria-valuetext", metres(toMetres(near)));
    $("farthest").setAttribute("aria-valuetext", metres(toMetres(far)));
    Object.assign($("span").style, { bottom: `${near * 100}%`, top: `${(1 - far) * 100}%` });
    hud.range(toMetres(near), toMetres(far));
  }
  const moveNear = (by) => setRange(+$("nearest").value + by, +$("farthest").value, "near");
  const moveFar = (by) => setRange(+$("nearest").value, +$("farthest").value + by, "far");
  view.addEventListener("wheel", (e) => { e.preventDefault(); const d = e.deltaY || e.deltaX; (e.shiftKey ? moveNear : moveFar)(-Math.sign(d) * Math.min(0.05, Math.abs(d) / 1200)); }, { passive: false });
  $("nearest").addEventListener("input", () => moveNear(0));
  $("farthest").addEventListener("input", () => moveFar(0));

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
    if (k === "+" || k === "=") moveFar(0.05);
    if (k === "-") moveFar(-0.05);
    if (k === "]") moveNear(0.05);
    if (k === "[") moveNear(-0.05);
    if (k === "1" || k === "2" || k === "3") setLift((k - 1) / 2);
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => keys.clear());

  setTime();
  moveFar(0);
  hud.lookFor(+$("kind").value);
  addEventListener("resize", resize);
  document.fonts.ready.then(resize);
  Promise.all([document.fonts.load(font(16)), document.fonts.load(font(16, true))]).then(resize);
  resize();
  requestAnimationFrame(frame);
}
