/**
 * The hero's voice field: a band of light particles drawn with raw WebGL (no
 * library, a few kilobytes). It ripples like a live waveform, follows the
 * pointer, and as the visitor scrolls (`progress` 0 → 1) the band turns to
 * face the camera and settles into three lines of "words": the voice becomes
 * text.
 */

const vertex = `
attribute vec3 a_grid; // x 0..1, row 0..1, random seed
uniform float u_time, u_progress, u_intro, u_aspect, u_pr, u_pointer, u_pointerOn, u_size;
varying vec3 v_color;
varying float v_alpha;

float hash(float n) { return fract(sin(n) * 43758.5453); }

void main() {
  float x = a_grid.x, row = a_grid.y, seed = a_grid.z;
  float p = smoothstep(0.0, 1.0, u_progress);
  float px = (x - 0.5) * 13.0;

  // Syllable-like packets travelling along the band.
  float envelope = 0.28 + 0.72 * pow(0.5 + 0.5 * sin(px * 1.15 - u_time * 1.1 + sin(u_time * 0.31) * 2.2), 2.0);
  envelope *= 0.55 + 0.45 * sin(px * 0.37 + u_time * 0.47 + 1.3);
  float bump = u_pointerOn * 0.85 * exp(-pow((px - u_pointer * 4.0) * 0.9, 2.0));
  // A random phase per row keeps crests from lining up into bright ridges.
  float phase = hash(floor(row * 64.0) + 1.0) * 6.2832;
  float wave = sin(px * 2.3 + u_time * 2.0 + phase) * 0.55 + sin(px * 5.1 - u_time * 2.7 + phase * 1.7) * 0.25;
  float amp = (envelope + bump) * (1.0 - p);
  float edge = smoothstep(0.0, 0.22, x) * smoothstep(1.0, 0.78, x);

  // Voice band: rows spread in depth, waveform in height.
  vec3 band = vec3(px, wave * amp * 0.8, (row - 0.5) * 1.6);
  // Text: rows gather into three lines, gaps between words appear.
  float line = floor(row * 2.999);
  vec3 text = vec3((x - 0.5) * 5.4, 0.42 - line * 0.42, 0.0);
  vec3 pos = mix(band, text, p);

  // Tilt: the band lies back, the text faces the viewer.
  float tilt = mix(0.95, 0.0, p);
  pos = vec3(pos.x, pos.y * cos(tilt) - pos.z * sin(tilt), pos.y * sin(tilt) + pos.z * cos(tilt));

  // Intro: particles gather from a scattered cloud.
  float intro = 1.0 - u_intro;
  pos += intro * intro * (vec3(hash(seed * 7.1), hash(seed * 3.7), hash(seed * 5.3)) - 0.5) * vec3(10.0, 6.0, 6.0);

  // Camera 7 units back, 38° vertical field of view.
  float depth = 7.0 - pos.z;
  float f = 1.0 / tan(radians(19.0));
  // The band runs low under the headline, the text lines settle mid-screen.
  float lift = mix(-1.8, -0.05, p);
  gl_Position = vec4(pos.x * f / u_aspect / depth, (pos.y + lift) * f / depth, 0.0, 1.0);
  gl_PointSize = u_size * u_pr * (1.0 + 0.6 * amp) * 7.0 / depth;

  vec3 cyan = vec3(0.39, 0.85, 0.95), blue = vec3(0.32, 0.40, 1.0), violet = vec3(0.62, 0.51, 1.0);
  v_color = x < 0.5 ? mix(cyan, blue, x * 2.0) : mix(blue, violet, (x - 0.5) * 2.0);
  // Irregular words; the last line stops short, like the end of a paragraph.
  float cell = x * 8.0 + line * 0.43;
  float word = step(0.16 + 0.22 * hash(floor(cell) + line * 13.0), fract(cell)) * step(x, line > 1.5 ? 0.62 : 1.0);
  float bandAlpha = edge * edge * (0.28 + 0.42 * clamp(abs(wave) * amp + 0.2, 0.0, 1.0));
  v_alpha = mix(bandAlpha, word * 0.95, p) * u_intro;
}`;

const fragment = `
precision mediump float;
varying vec3 v_color;
varying float v_alpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * v_alpha;
  gl_FragColor = vec4(v_color * a, a);
}`;

export type VoiceField = {
  setProgress(value: number): void;
  setPointer(x: number | null): void;
  setRunning(value: boolean): void;
  destroy(): void;
};

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
  return shader;
}

/** Starts the field on `canvas`, or returns null when WebGL is unavailable. */
export function createVoiceField(canvas: HTMLCanvasElement, { dense }: { dense: boolean }): VoiceField | null {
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
  const rows = dense ? 26 : 15;
  const data = new Float32Array(columns * rows * 3);
  let offset = 0;
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      data[offset++] = column / (columns - 1);
      data[offset++] = row / (rows - 1);
      data[offset++] = Math.random() * 100;
    }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program, "a_grid");
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    time: uniform("u_time"), progress: uniform("u_progress"), intro: uniform("u_intro"),
    aspect: uniform("u_aspect"), pr: uniform("u_pr"), pointer: uniform("u_pointer"),
    pointerOn: uniform("u_pointerOn"), size: uniform("u_size"),
  };

  let progress = 0;
  let pointer = 0;
  let pointerTarget: number | null = null;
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
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const draw = (now: number) => {
    frame = 0;
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += delta;
    const intro = Math.min(1, (now - born) / 1800);
    pointer += ((pointerTarget ?? pointer) - pointer) * 0.08;
    pointerOn += ((pointerTarget === null ? 0 : 1) - pointerOn) * 0.05;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.time, clock);
    gl.uniform1f(u.progress, progress);
    gl.uniform1f(u.intro, 1 - Math.pow(1 - intro, 4));
    gl.uniform1f(u.aspect, canvas.width / canvas.height);
    gl.uniform1f(u.pr, ratio);
    gl.uniform1f(u.pointer, pointer);
    gl.uniform1f(u.pointerOn, pointerOn);
    gl.uniform1f(u.size, dense ? 3.2 : 3.6);
    gl.drawArrays(gl.POINTS, 0, columns * rows);
    if (running) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  return {
    setProgress(value) {
      progress = value;
      if (!running && !frame) frame = requestAnimationFrame(draw);
    },
    setPointer(x) { pointerTarget = x; },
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
