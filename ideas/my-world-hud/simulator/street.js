// Draws the made-up street: plain, muted buildings, so the layer is the colour.
window.makeStreet = (places) => {
  const EYE = 1.7, NEAR = 0.4, KERB = 5, WALL = 9;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Each building is a box: west, east, south, north, height, tone.
  const boxes = [];
  for (const side of [-1, 1])
    for (const end of [-1, 1])
      for (const northSouth of [true, false])
        for (let along = WALL + (northSouth ? 0 : 14); along < 420; ) {
          const length = 9 + random() * 12, deep = 11 + random() * 3;
          const across = side > 0 ? [WALL, WALL + deep] : [-WALL - deep, -WALL];
          const run = end > 0 ? [along, along + length] : [-along - length, -along];
          const height = 6 + random() * 9 + (along > 150 ? random() * 8 : 0);
          boxes.push([...(northSouth ? [...across, ...run] : [...run, ...across]), height, random()]);
          along += length + (random() < 0.12 ? 5 : 0);
        }
  for (let i = 0; i < 90; i++) {
    const a = random() * 6.283, d = 520 + random() * 1500, w = 18 + random() * 45;
    const e = Math.sin(a) * d, n = Math.cos(a) * d;
    if (Math.abs(e) < 40 || Math.abs(n) < 40) continue;
    boxes.push([e - w, e + w, n - w, n + w, 14 + random() * 38, random()]);
  }

  // Sky top, sky at the horizon, light on the walls, by hour.
  const HOURS = [
    [0, [14, 20, 48], [38, 44, 82], 0.2], [5, [22, 32, 72], [88, 78, 112], 0.28],
    [7, [96, 134, 186], [240, 186, 150], 0.72], [10, [92, 148, 206], [196, 216, 230], 1],
    [16, [92, 148, 206], [204, 216, 224], 1], [18.5, [58, 74, 138], [246, 158, 118], 0.66],
    [20.5, [26, 34, 84], [120, 84, 124], 0.34], [22, [14, 20, 48], [44, 46, 86], 0.22], [24, [14, 20, 48], [38, 44, 82], 0.2],
  ];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c) => `rgb(${c.map(Math.round).join()})`;
  const light = (hour) => {
    const i = HOURS.findIndex((h) => h[0] > hour), a = HOURS[i - 1] || HOURS[0], b = HOURS[i] || HOURS[8];
    const t = b === a ? 0 : (hour - a[0]) / (b[0] - a[0]);
    return { top: mix(a[1], b[1], t), low: mix(a[2], b[2], t), sun: a[3] + (b[3] - a[3]) * t };
  };

  return {
    // Is this spot in the road or on a pavement, rather than inside a wall?
    walkable: (e, n) => (Math.abs(e) < WALL - 1 || Math.abs(n) < WALL - 1) && Math.max(Math.abs(e), Math.abs(n)) < 400,

    draw(c, w, h, focal, me, minute) {
      const { top, low, sun } = light(minute / 60);
      const a = me.heading / 57.29578, p = me.pitch / 57.29578;
      const sa = Math.sin(a), ca = Math.cos(a), sp = Math.sin(p), cp = Math.cos(p);
      const eye = (e, n, z) => {
        const x = e - me.east, y = n - me.north, f = x * sa + y * ca, u = z - EYE;
        return [x * ca - y * sa, u * cp - f * sp, f * cp + u * sp];
      };
      const fill = (points, colour) => {
        const v = points.map((q) => eye(...q)), shape = [];
        v.forEach((q, i) => {
          const r = v[(i + 1) % v.length];
          if (q[2] >= NEAR) shape.push(q);
          if (q[2] >= NEAR !== r[2] >= NEAR) {
            const t = (NEAR - q[2]) / (r[2] - q[2]);
            shape.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t, NEAR]);
          }
        });
        if (shape.length < 3) return;
        c.beginPath();
        for (const q of shape) c.lineTo(w / 2 + (focal * q[0]) / q[2], h / 2 - (focal * q[1]) / q[2]);
        c.fillStyle = colour;
        c.fill();
      };
      const haze = (colour, d) => css(mix(colour, low, 1 - Math.exp(-d / 900)));

      const horizon = h / 2 + focal * Math.tan(p);
      const sky = c.createLinearGradient(0, horizon - focal * 0.75, 0, horizon);
      sky.addColorStop(0, css(top));
      sky.addColorStop(1, css(low));
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      c.fillStyle = css(mix([0, 0, 0], [118, 122, 126], sun));
      c.fillRect(0, horizon, w, h);

      const flat = (w0, e0, s0, n0, colour) => fill([[w0, s0, 0], [e0, s0, 0], [e0, n0, 0], [w0, n0, 0]], colour);
      const road = css(mix([0, 0, 0], [82, 86, 94], sun)), paint = css(mix([0, 0, 0], [196, 196, 188], sun));
      flat(-KERB, KERB, -450, 450, road);
      flat(-450, 450, -KERB, KERB, road);
      for (let d = 12; d < 150; d += 7)
        for (const s of [-1, 1]) {
          flat(-0.12, 0.12, s * d, s * (d + 3), paint);
          flat(s * d, s * (d + 3), -0.12, 0.12, paint);
        }

      const far = (b) => Math.hypot((b[0] + b[1]) / 2 - me.east, (b[2] + b[3]) / 2 - me.north);
      for (const [d, b] of boxes.map((b) => [far(b), b]).sort((x, y) => y[0] - x[0])) {
        const [x0, x1, y0, y1, top, tone] = b;
        if (eye((x0 + x1) / 2, (y0 + y1) / 2, 0)[2] < -40) continue;
        const wall = mix([118, 112, 116], [186, 172, 160], tone);
        const faces = [];
        if (me.east < x0) faces.push([[x0, y0], [x0, y1], 0.82]);
        if (me.east > x1) faces.push([[x1, y0], [x1, y1], 0.94]);
        if (me.north < y0) faces.push([[x0, y0], [x1, y0], 0.7]);
        if (me.north > y1) faces.push([[x0, y1], [x1, y1], 1]);
        for (const [q, r, shade] of faces) {
          const lit = wall.map((v) => v * shade * sun);
          fill([[...q, 0], [...r, 0], [...r, top], [...q, top]], haze(lit, d));
          if (d > 170) continue;
          const length = Math.hypot(r[0] - q[0], r[1] - q[1]), across = Math.max(2, Math.round(length / 3.4));
          for (let floor = 0; 4 + floor * 3.1 + 1.7 < top; floor++)
            for (let i = 0; i < across; i++) {
              const at = (t) => [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t];
              const lamp = sun < 0.8 && (Math.sin(tone * 999 + floor * 7.3 + i * 13.7) + 1) / 2 > 0.62;
              const glass = lamp ? [214, 168, 104] : [70, 84, 104].map((v) => v * (0.35 + sun * 0.65));
              const z = 4 + floor * 3.1, s = at((i + 0.28) / across), t = at((i + 0.72) / across);
              fill([[...s, z], [...t, z], [...t, z + 1.7], [...s, z + 1.7]], haze(glass, d));
            }
        }
      }

      // A real shopfront for each nearby place, so a misplaced label shows.
      for (const q of places) {
        const d = Math.hypot(q.east - me.east, q.north - me.north);
        if (d > 170 || q.kind === 5) continue;
        const onEastWall = Math.abs(q.east) === WALL && Math.abs(q.north) !== WALL;
        const span = (z0, z1, out, colour) => {
          const pull = 1 - out / WALL;
          fill(onEastWall
            ? [[q.east, q.north - 3, z1], [q.east, q.north + 3, z1], [q.east * pull, q.north + 3, z0], [q.east * pull, q.north - 3, z0]]
            : [[q.east - 3, q.north, z1], [q.east + 3, q.north, z1], [q.east + 3, q.north * pull, z0], [q.east - 3, q.north * pull, z0]], colour);
        };
        span(0.3, 2.7, 0.05, haze(sun < 0.8 ? [206, 170, 116] : [74, 86, 100], d));
        span(2.7, 3.4, 1.2, haze([136, 78, 72].map((v) => v * (0.3 + sun * 0.7)), d));
      }
    },
  };
};
