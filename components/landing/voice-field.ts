/**
 * The hero's voice field: light particles drawn with raw WebGL (no library, a
 * few kilobytes). At rest they ripple as a live waveform under the headline
 * and follow the pointer. As the visitor scrolls (`progress` 0 → 1) every
 * particle leaves the band, arcs through depth and lands on a dot of the
 * mantra, written left to right in dot-matrix letters: the voice becomes
 * text. The mantra holds, breathes in depth and parts around the pointer,
 * then rushes past the camera as the story takes over.
 */

const vertex = `
attribute vec3 a_grid;   // band x 0..1, row 0..1, random seed
attribute vec3 a_target; // mantra dot x, y (block height = 1), 1 when the particle has a dot
uniform float u_time, u_progress, u_intro, u_aspect, u_pr, u_size, u_dot, u_scale, u_width, u_pointerOn;
uniform vec2 u_pointer, u_tilt;
varying vec3 v_color;
varying float v_alpha, v_core;

const float HALF = 2.4103; // 7 * tan(19°): half the visible height on the text plane

float hash(float n) { return fract(sin(n) * 43758.5453); }
vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }

void main() {
  float x = a_grid.x, row = a_grid.y, seed = a_grid.z;
  bool lit = a_target.z > 0.5;
  float px = (x - 0.5) * 13.0;
  vec2 pointer = u_pointer * vec2(HALF * u_aspect, -HALF);

  // Voice band: syllable-like packets travelling along a tilted ribbon.
  float envelope = 0.28 + 0.72 * pow(0.5 + 0.5 * sin(px * 1.15 - u_time * 1.1 + sin(u_time * 0.31) * 2.2), 2.0);
  envelope *= 0.55 + 0.45 * sin(px * 0.37 + u_time * 0.47 + 1.3);
  float bump = u_pointerOn * 0.85 * exp(-pow((px - pointer.x) * 0.9, 2.0));
  float phase = hash(floor(row * 64.0) + 1.0) * 6.2832; // crests never line up
  float wave = sin(px * 2.3 + u_time * 2.0 + phase) * 0.55 + sin(px * 5.1 - u_time * 2.7 + phase * 1.7) * 0.25;
  float amp = envelope + bump;
  vec3 band = rotX(vec3(px, wave * amp * 0.8, (row - 0.5) * 1.6), 0.95) + vec3(0.0, -1.8, 0.0);

  // Timeline: the mantra writes itself left to right, holds, then leaves.
  float along = lit ? a_target.x / u_width + 0.5 : x;
  float f = smoothstep(0.0, 1.0, clamp((u_progress - 0.04 - along * 0.3) / 0.28, 0.0, 1.0));
  float leave = smoothstep(0.84, 1.0, u_progress);

  vec3 text = vec3(a_target.xy * u_scale, 0.0);
  text.z += 0.14 * sin(text.x * 1.2 - u_time * 1.3) * cos(text.y * 2.0 + u_time * 0.7);
  // Particles without a dot become slow dust, scattered in depth.
  vec3 dust = (vec3(hash(seed * 7.1), hash(seed * 3.7), hash(seed * 5.3)) - 0.5) * vec3(16.0, 9.0, 9.0);
  dust += vec3(sin(u_time * 0.13 + seed), cos(u_time * 0.11 + seed * 1.3), sin(u_time * 0.09 + seed * 0.7)) * 0.35;
  vec3 goal = lit ? text : dust;

  // Flight: each particle bows out of the plane and swirls on its way.
  float arc = sin(f * 3.14159);
  vec3 swirl = vec3(cos(seed * 2.1), sin(seed * 3.3), 0.4 + hash(seed * 9.0)) * arc * vec3(0.7, 0.55, 2.2);
  vec3 pos = mix(band, goal, f) + swirl;

  // The pointer parts the letters; displaced dots lift toward the viewer.
  vec2 away = pos.xy - pointer;
  float reach = length(away);
  float push = u_pointerOn * f * (1.0 - leave) * smoothstep(0.9, 0.0, reach) * (lit ? 1.0 : 0.3);
  pos.xy += away / max(reach, 0.001) * push * 0.34;
  pos.z += push * 1.4;

  // Exit: the text rushes past the camera.
  float rush = leave * leave * (3.4 + 4.0 * hash(seed * 11.0));
  pos.xy *= 1.0 + leave * 0.5;
  pos.z += rush;

  // Camera parallax (pointer, or a slow sway on touch screens).
  pos = rotX(rotY(pos, u_tilt.x * 0.2), u_tilt.y * 0.13);

  // Intro: particles gather from a scattered cloud.
  float intro = 1.0 - u_intro;
  pos += intro * intro * (vec3(hash(seed * 7.1), hash(seed * 3.7), hash(seed * 5.3)) - 0.5) * vec3(10.0, 6.0, 6.0);

  // Camera 7 units back, 38° vertical field of view.
  float depth = max(0.2, 7.0 - pos.z);
  float focal = 1.0 / tan(radians(19.0));
  gl_Position = vec4(pos.x * focal / u_aspect / depth, pos.y * focal / depth, 0.0, 1.0);
  float bandSize = u_size * (1.0 + 0.6 * amp * (1.0 - f));
  float size = mix(bandSize, lit ? u_dot : u_size * 0.7, f) * (1.0 + push * 0.6);
  gl_PointSize = size * u_pr * 7.0 / depth;

  vec3 cyan = vec3(0.39, 0.85, 0.95), blue = vec3(0.36, 0.46, 1.0), violet = vec3(0.66, 0.55, 1.0);
  float hue = mix(x, along, f);
  v_color = hue < 0.5 ? mix(cyan, blue, hue * 2.0) : mix(blue, violet, (hue - 0.5) * 2.0);
  v_color = mix(v_color, vec3(1.0), push * 0.6 + (lit ? 0.3 * f : 0.0));
  float edge = smoothstep(0.0, 0.22, x) * smoothstep(1.0, 0.78, x);
  float bandAlpha = edge * edge * (0.28 + 0.42 * clamp(abs(wave) * amp + 0.2, 0.0, 1.0));
  float twinkle = 0.82 + 0.18 * sin(u_time * 2.6 + seed * 12.0);
  float textAlpha = lit ? 0.98 * twinkle : 0.07 + 0.09 * twinkle;
  v_alpha = mix(bandAlpha, textAlpha, f) * u_intro * smoothstep(0.35, 1.6, depth) * (1.0 - leave * leave * 0.7);
  v_core = f * (lit ? 1.0 : 0.0);
}`;

const fragment = `
precision mediump float;
varying vec3 v_color;
varying float v_alpha, v_core;
void main() {
  float d = length(gl_PointCoord - 0.5);
  // Soft glow on the band, crisp round dots in the letters.
  float a = (1.0 - smoothstep(mix(0.0, 0.34, v_core), 0.5, d)) * v_alpha;
  gl_FragColor = vec4(v_color * a, a);
}`;

export type VoiceField = {
  setProgress(value: number): void;
  setPointer(point: { x: number; y: number } | null): void;
  setRunning(value: boolean): void;
  destroy(): void;
};

type Options = {
  dense: boolean;
  /** Lines of the mantra the particles write. */
  mantra: string[];
  /** CSS font-family of the headline, reused for the dotted letters. */
  font: string;
};

/** Field of view constants shared with the vertex shader. */
const HALF = 7 * Math.tan((19 * Math.PI) / 180);

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
  return shader;
}

type Mantra = { dots: Float32Array; width: number; step: number };

/**
 * Draws the mantra once on a small offscreen canvas and samples it on a
 * regular grid, so the letters come out as an even dot matrix. The grid step
 * is chosen for about `budget` dots. Coordinates are in units of the text
 * block's height, centred on 0.
 */
function sampleMantra(lines: string[], font: string, budget: number): Mantra {
  const size = 160;
  const lineHeight = size * 1.02;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return { dots: new Float32Array(0), width: 1, step: 1 };
  const setFont = () => {
    context.font = `800 ${size}px ${font}`;
    if ("letterSpacing" in context) (context as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-6px";
  };
  setFont();
  const width = Math.ceil(Math.max(...lines.map((line) => context.measureText(line).width))) + 24;
  const height = Math.ceil(lineHeight * lines.length) + 24;
  canvas.width = width;
  canvas.height = height;
  setFont(); // resizing resets the context state
  context.fillStyle = "#fff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  lines.forEach((line, index) => context.fillText(line, width / 2, 12 + lineHeight * (index + 0.5)));
  const pixels = context.getImageData(0, 0, width, height).data;

  let filled = 0;
  for (let index = 3; index < pixels.length; index += 4) if (pixels[index] > 127) filled++;
  const step = Math.max(2, Math.sqrt(filled / budget));
  const points: number[] = [];
  const block = lineHeight * lines.length;
  for (let y = step / 2; y < height; y += step)
    for (let x = step / 2; x < width; x += step) {
      if (pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] <= 127) continue;
      points.push((x - width / 2) / block, -(y - height / 2) / block);
    }
  return { dots: new Float32Array(points), width: width / block, step: step / block };
}

/** Starts the field on `canvas`, or returns null when WebGL is unavailable. */
export function createVoiceField(canvas: HTMLCanvasElement, { dense, mantra, font }: Options): VoiceField | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, vertex);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const columns = dense ? 220 : 120;
  const rows = dense ? 26 : 16;
  const count = columns * rows;
  const grid = new Float32Array(count * 3);
  let offset = 0;
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      grid[offset++] = column / (columns - 1);
      grid[offset++] = row / (rows - 1);
      grid[offset++] = Math.random() * 100;
    }
  const bind = (name: string, data: Float32Array, usage: number) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
    return buffer;
  };
  bind("a_grid", grid, gl.STATIC_DRAW);
  const targets = new Float32Array(count * 3);
  const targetBuffer = bind("a_target", targets, gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    time: uniform("u_time"), progress: uniform("u_progress"), intro: uniform("u_intro"),
    aspect: uniform("u_aspect"), pr: uniform("u_pr"), size: uniform("u_size"), dot: uniform("u_dot"),
    scale: uniform("u_scale"), width: uniform("u_width"), pointer: uniform("u_pointer"),
    pointerOn: uniform("u_pointerOn"), tilt: uniform("u_tilt"),
  };

  // Band particles are taken left to right, so each one flies to a dot near
  // its own place in the band. The letters take a few thousand of them, big
  // enough to read as a dot matrix; the rest stays behind as dust in depth.
  const byColumn = Array.from({ length: count }, (_, index) => index)
    .sort((a, b) => (a % columns) - (b % columns) || grid[a * 3 + 2] - grid[b * 3 + 2]);
  let layout: Mantra | null = null;
  let narrow: boolean | null = null;
  const place = () => {
    const isNarrow = canvas.clientWidth / Math.max(1, canvas.clientHeight) < 0.95;
    if (isNarrow === narrow) return;
    narrow = isNarrow;
    // Portrait screens break the long lines at their first space so the
    // letters stay large.
    const lines = isNarrow
      ? mantra.flatMap((line) => (line.length > 9 && line.includes(" ") ? [line.slice(0, line.indexOf(" ")), line.slice(line.indexOf(" ") + 1)] : [line]))
      : mantra;
    layout = sampleMantra(lines, font, dense ? 2600 : 1150);
    const dots = layout.dots;
    const total = dots.length / 2;
    const order = Array.from({ length: total }, (_, index) => index).sort((a, b) => dots[a * 2] - dots[b * 2]);
    targets.fill(0);
    const used = Math.min(total, count);
    for (let k = 0; k < used; k++) {
      const dot = order[Math.floor((k * total) / used)];
      const particle = byColumn[Math.floor((k * count) / used)];
      targets[particle * 3] = dots[dot * 2];
      targets[particle * 3 + 1] = dots[dot * 2 + 1];
      targets[particle * 3 + 2] = 1;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, targetBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, targets);
  };

  let progress = 0;
  const pointer = { x: 0, y: 0 };
  let pointerTarget: { x: number; y: number } | null = null;
  let pointerOn = 0;
  let running = true;
  let frame = 0;
  let clock = 0;
  let last = performance.now();
  const born = last;
  const ratio = Math.min(window.devicePixelRatio || 1, dense ? 1.75 : 1.5);

  const resize = () => {
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    place();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  // The headline font is normally ready; redraw the letters if it was not.
  document.fonts?.ready.then(() => {
    narrow = null;
    if (running || frame) place();
  });

  const draw = (now: number) => {
    frame = 0;
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += delta;
    const intro = Math.min(1, (now - born) / 1800);
    if (pointerTarget) {
      pointer.x += (pointerTarget.x - pointer.x) * 0.09;
      pointer.y += (pointerTarget.y - pointer.y) * 0.09;
    }
    pointerOn += ((pointerTarget ? 1 : 0) - pointerOn) * 0.05;
    const aspect = canvas.width / canvas.height;
    // The mantra fills most of the width, never more than half the height.
    const blockWidth = layout?.width ?? 1;
    const scale = Math.min((HALF * 2 * aspect * (narrow ? 0.86 : 0.8)) / blockWidth, HALF * (narrow ? 0.9 : 0.98));
    // Dots cover about two thirds of the grid step: a legible dot matrix.
    const pixelsPerUnit = canvas.clientHeight / (HALF * 2);
    const dotSize = Math.min(9, Math.max(2.4, (layout?.step ?? 0.02) * scale * pixelsPerUnit * 0.7));
    const sway = 1 - pointerOn;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.time, clock);
    gl.uniform1f(u.progress, progress);
    gl.uniform1f(u.intro, 1 - Math.pow(1 - intro, 4));
    gl.uniform1f(u.aspect, aspect);
    gl.uniform1f(u.pr, ratio);
    gl.uniform1f(u.size, dense ? 3.2 : 3.4);
    gl.uniform1f(u.dot, dotSize);
    gl.uniform1f(u.scale, scale);
    gl.uniform1f(u.width, blockWidth);
    gl.uniform2f(u.pointer, pointer.x, pointer.y);
    gl.uniform1f(u.pointerOn, pointerOn);
    gl.uniform2f(u.tilt, pointer.x * pointerOn + Math.sin(clock * 0.31) * 0.6 * sway, pointer.y * pointerOn + Math.cos(clock * 0.23) * 0.4 * sway);
    gl.drawArrays(gl.POINTS, 0, count);
    if (running) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  return {
    setProgress(value) {
      progress = value;
      if (!running && !frame) frame = requestAnimationFrame(draw);
    },
    setPointer(point) { pointerTarget = point; },
    setRunning(value) {
      if (value === running) return;
      running = value;
      last = performance.now();
      if (running && !frame) frame = requestAnimationFrame(draw);
    },
    destroy() {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
