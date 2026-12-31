// Draws the street from its map outlines: plain walls and roofs in muted
// colours, so the layer supplies the colour. WebGL, drawn behind the layer.
window.makeStreet = (street) => {
  const STYLES = {
    timber: [198, 192, 180], white: [206, 205, 200], brick: [142, 94, 78], stone: [168, 152, 126],
    blue: [132, 146, 162], cream: [192, 178, 150], tower: [146, 138, 122],
  };
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Seven numbers per corner: place, colour, and how much it glows after dark.
  const mesh = [];
  const quad = (a, b, c, d, colour, glow = 0) => {
    for (const p of [a, b, c, a, c, d]) mesh.push(...p, ...colour.map((v) => v / 255), glow);
  };
  const shade = (colour, k) => colour.map((v) => v * k);

  const inside = (outline, x, y) => {
    let hit = false;
    outline.forEach(([ax, ay], i) => {
      const [bx, by] = outline[(i + 1) % outline.length];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) hit = !hit;
    });
    return hit;
  };
  const inAny = (x, y) => street.buildings.some((b) => inside(b[2], x, y));
  const nearest = ([ax, ay], [bx, by], x, y) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return { t, d: Math.hypot(ax + dx * t - x, ay + dy * t - y) };
  };
  const roadDistance = (x, y) => Math.min(...street.roads.flatMap((r) => r.line.slice(1).map((q, i) => nearest(r.line[i], q, x, y).d)));

  // Ground, then roads as ribbons
  quad([-6000, -6000, 0], [6000, -6000, 0], [6000, 6000, 0], [-6000, 6000, 0], [116, 112, 102]);
  for (const { line, half } of street.roads)
    line.slice(1).forEach((b, i) => {
      const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      const ribbon = (w, z, colour, from = 0, to = l) => {
        const at = (s, side) => [a[0] + ((b[0] - a[0]) * s) / l + nx * side, a[1] + ((b[1] - a[1]) * s) / l + ny * side, z];
        quad(at(from, -w), at(to, -w), at(to, w), at(from, w), colour);
      };
      ribbon(half + 3, 0.02, [138, 104, 92]);  // brick pavement
      ribbon(half, half > 3 ? 0.08 : 0.06, [84, 86, 90], -0.6, l + 0.6);
      if (half > 3) for (let s = 1; s + 2 < l; s += 6) ribbon(0.06, 0.12, [200, 200, 194], s, s + 2.5);
    });

  // Walls, windows, beams and roofs
  const walls = [], solid = [];  // walls you can walk up to, and all that block the view
  for (const [style, storeys, outline] of street.buildings) {
    const colour = shade(STYLES[style], 0.9 + random() * 0.18), top = style === "tower" ? 27 : storeys * 2.7 + 0.9;
    const middle = [0, 1].map((k) => outline.reduce((s, p) => s + p[k], 0) / outline.length);
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.3) return;
      solid.push([...a, ...b, style === "tower" ? top : top + 1.5]);  // most of the roof
      let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (inside(outline, mx + nx * 0.2, my + ny * 0.2)) { nx = -nx; ny = -ny; }
      const wall = shade(colour, 0.82 + 0.18 * nx * 0.6 - 0.12 * ny);
      quad([...a, 0], [...b, 0], [...b, top], [...a, top], wall);
      const at = (s, z, out) => [a[0] + ((b[0] - a[0]) * s) / l + nx * out, a[1] + ((b[1] - a[1]) * s) / l + ny * out, z];
      const panel = (s0, s1, z0, z1, out, c, glow) => quad(at(s0, z0, out), at(s1, z0, out), at(s1, z1, out), at(s0, z1, out), c, glow);

      if (style !== "tower") {  // a roof sloping in from every wall
        const inner = ([x, y]) => [x + (middle[0] - x) * 0.55, y + (middle[1] - y) * 0.55, top + 2.6];
        const tile = style === "stone" && storeys === 3 ? [104, 100, 96] : [112, 76, 62];
        quad([...a, top], [...b, top], inner(b), inner(a), shade(tile, 0.85 + 0.15 * nx));
        quad(inner(a), inner(b), [...middle, top + 2.6], inner(a), shade(tile, 0.95));  // the flat top
      } else for (const s of [0, l - 1.2]) panel(s, s + 1.2, top, top + 3, 0, wall);

      if (l < 2 || inAny(mx + nx * 0.6, my + ny * 0.6) || roadDistance(mx, my) > 18) return;
      walls.push({ a, b, l, nx, ny, panel });
      if (style === "tower") return;
      const across = Math.max(1, Math.round(l / 2.8));
      for (let floor = 0; floor < storeys; floor++)
        for (let k = 0; k < across; k++) {
          const s = ((k + 0.5) * l) / across, z = 0.9 + floor * 2.8 + (floor ? 0.4 : 0);
          panel(s - 0.55, s + 0.55, z, z + 1.4, 0.05, [70, 80, 94], random() < 0.45 ? 1 : 0);
        }
      if (style === "timber") {
        const beam = [62, 50, 44];
        for (let s = 0; s <= l; s += l / Math.max(2, Math.round(l / 1.4))) panel(Math.max(0, s - 0.09), Math.min(l, s + 0.09), 0, top, 0.03, beam);
        for (const z of [0, 2.9, top - 0.25]) panel(0, l, z, z + 0.22, 0.035, beam);
      }
    });
  }

  // Where each place is anchored: just outside its own front wall, so that the
  // buildings beside it don't count as hiding it. Then a shopfront there for each
  // business, so a misplaced label shows.
  for (const p of street.places) {
    [p.east, p.north] = p.at;
    // Past the mapped buildings there is no telling what is in the way.
    const { west, east, south, north } = street.bounds;
    const mapped = p.east > west && p.east < east && p.north > south && p.north < north;
    p.height = mapped ? 3 : 0;
    p.radius = 0.5;
    const near = walls.map((w) => ({ w, ...nearest(w.a, w.b, ...p.at) })).sort((x, y) => x.d - y.d)[0];
    if (!near || near.d > (p.building === false ? 1.5 : 4)) {
      const own = street.buildings.find((b) => inside(b[2], ...p.at));
      if (own) {
        p.height = own[0] === "tower" ? 27 : own[1] * 2.7;
        p.radius = Math.max(...own[2].map(([x, y]) => Math.hypot(x - p.east, y - p.north))) + 0.1;
      }
      continue;
    }
    const { a, b, nx, ny } = near.w;
    p.east = a[0] + (b[0] - a[0]) * near.t + nx * 0.6;
    p.north = a[1] + (b[1] - a[1]) * near.t + ny * 0.6;
    if (p.building === false) continue;
    const { l, panel } = near.w, wide = Math.min(l * 0.9, 4.6), s = Math.max(wide / 2, Math.min(l - wide / 2, near.t * l));
    panel(s - wide / 2, s + wide / 2, 0.4, 2.5, 0.09, [78, 90, 102], 1);
    panel(s - wide / 2 - 0.1, s + wide / 2 + 0.1, 2.5, 3.1, 0.14, [[52, 62, 58], [66, 48, 50], [46, 54, 74], [70, 64, 56]][Math.floor(random() * 4)]);
  }

  // Trees along the skyline
  for (let a = 0; a < 6.28; a += 0.025) {
    const r = 420 + random() * 500, h = 10 + random() * 12, w = r * 0.022;
    const e = Math.sin(a) * r, n = Math.cos(a) * r, c = Math.cos(a) * w, s = Math.sin(a) * w;
    quad([e - c, n + s, 0], [e + c, n - s, 0], [e + c * 0.6, n - s * 0.6, h], [e - c * 0.6, n + s * 0.6, h], shade([78, 88, 66], 0.8 + random() * 0.4));
  }

  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { antialias: true });
  let uniform;
  if (gl) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, `
        attribute vec3 at; attribute vec3 colour; attribute float glow;
        uniform vec3 eye; uniform float near; uniform vec4 turn; uniform vec2 zoom;
        varying vec3 c; varying float g; varying vec3 away;
        void main() {
          vec3 p = at - eye;
          float ahead = p.x * turn.x + p.y * turn.y;
          float depth = ahead * turn.w + p.z * turn.z;
          gl_Position = vec4(zoom.x * (p.x * turn.y - p.y * turn.x), zoom.y * (p.z * turn.w - ahead * turn.z),
                             depth * 1.0001 - 2.0 * near, depth);
          c = colour; g = glow; away = p;
        }`],
      [gl.FRAGMENT_SHADER, `
        precision highp float;
        varying vec3 c; varying float g; varying vec3 away;
        uniform float sun; uniform float clear; uniform vec3 low;
        void main() {
          vec3 lit = mix(c * sun, vec3(0.84, 0.66, 0.41), g * clamp((0.85 - sun) * 2.5, 0.0, 1.0));
          gl_FragColor = vec4(mix(lit, low, 1.0 - exp(-length(away) / clear)), 1.0);
        }`],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
    [["at", 3, 0], ["colour", 3, 12], ["glow", 1, 24]].forEach(([name, size, offset]) => {
      const i = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, offset);
    });
    gl.enable(gl.DEPTH_TEST);
    uniform = (name) => gl.getUniformLocation(program, name);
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
    const i = HOURS.findIndex((h) => h[0] > hour), a = HOURS[i - 1], b = HOURS[i], t = (hour - a[0]) / (b[0] - a[0]);
    return { top: mix(a[1], b[1], t), low: mix(a[2], b[2], t), sun: a[3] + (b[3] - a[3]) * t };
  };

  return {
    walls: solid,

    walkable(e, n) {
      const b = street.bounds;
      return e > b.west && e < b.east && n > b.south && n < b.north &&
        ![[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([x, y]) => inAny(e + x, n + y));
    },

    // from: where the picture is taken from, { east, north, up, heading, pitch }.
    draw(c, w, h, focal, from, minute, ratio) {
      const { top, low, sun } = light(minute / 60), a = from.heading / 57.29578, p = from.pitch / 57.29578;
      const horizon = h / 2 + focal * Math.max(-20, Math.tan(p)), sky = c.createLinearGradient(0, horizon - focal * 0.75, 0, horizon);
      sky.addColorStop(0, css(top));
      sky.addColorStop(1, css(low));
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      if (!gl) return;
      const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      gl.viewport(0, 0, pw, ph);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(uniform("eye"), from.east, from.north, from.up);
      // Up high, nothing is close. Moving the near limit out keeps the ground from flickering.
      gl.uniform1f(uniform("near"), Math.max(0.25, from.up / 5));
      gl.uniform1f(uniform("clear"), 1100 + from.up * 12);
      gl.uniform4f(uniform("turn"), Math.sin(a), Math.cos(a), Math.sin(p), Math.cos(p));
      gl.uniform2f(uniform("zoom"), (2 * focal) / w, (2 * focal) / h);
      gl.uniform1f(uniform("sun"), sun);
      gl.uniform3f(uniform("low"), ...low.map((v) => v / 255));
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 7);
      c.drawImage(canvas, 0, 0, w, h);
    },
  };
};
