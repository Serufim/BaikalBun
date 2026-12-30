import { INTERNAL_WIDTH, INTERNAL_HEIGHT } from '../config.js';

const VERTEX_SHADER = `
attribute vec2 aPos;
attribute vec2 aUv;
varying vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;

varying vec2 vUv;
uniform sampler2D uTex;
uniform float uTime;
uniform int uMode;         // 0 = OFF, 1 = SOFT, 2 = ARCADE
uniform float uScanlines;  // 0.0 or 1.0
uniform float uCurvature;  // 0.0 or 1.0
uniform float uNitro;      // 0.0 .. 1.0
uniform float uBlood;      // 0.0 .. 1.0 (Arcade damage / low HP blood vignette)
uniform float uGlitch;     // 0.0 .. 1.0 (VHS tear, chromatic aberration, sparse snow)
uniform float uStaticFill; // 0.0 .. 1.0 (Full-screen TV static snow takeover on Game Over)
uniform vec2 uSourceSize;

float hash12(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec2 curveUV(vec2 uv) {
  vec2 c = uv * 2.0 - 1.0;
  vec2 offset = abs(c.yx) / vec2(6.5, 4.8);
  c = c + c * offset * offset;
  return c * 0.5 + 0.5;
}

float roundedMask(vec2 uv) {
  vec2 p = abs(uv * 2.0 - 1.0);
  vec2 b = vec2(0.985, 0.98);
  float r = 0.055;
  vec2 d = max(p - (b - r), 0.0);
  float dist = length(d) - r;
  return smoothstep(0.015, -0.005, dist);
}

void main() {
  bool useCurve = (uMode != 0 && uCurvature > 0.5);
  vec2 uv = useCurve ? curveUV(vUv) : vUv;

  // Outside CRT tube bezel -> deep warm charcoal plastic frame
  if (useCurve && (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0)) {
    gl_FragColor = vec4(0.02, 0.015, 0.03, 1.0);
    return;
  }

  // VHS horizontal tear offset when damaged / glitching (applies even in CRT: OFF!)
  vec2 sampleUv = uv;
  float glitchActive = max(uGlitch, uStaticFill);
  if (glitchActive > 0.01) {
    float band = floor(uv.y * 42.0);
    float tTick = floor(uTime * 18.0);
    float rBand = hash12(vec2(band, tTick));
    float tearChance = mix(0.84, 0.42, clamp(glitchActive, 0.0, 1.0));
    if (rBand > tearChance) {
      float tearAmp = uGlitch * (uGlitch <= 0.32 ? 0.012 : 0.042) + uStaticFill * 0.048;
      sampleUv.x = clamp(sampleUv.x + (rBand - 0.5) * 2.0 * tearAmp, 0.0, 1.0);
    }
  }

  // Chromatic aberration (subtle base in ARCADE, boosted during nitro & damage glitches)
  float caBase = (uMode == 2) ? 0.001 : 0.0;
  float caNitro = (uMode == 0) ? 0.0 : uNitro * (uMode == 2 ? 0.0036 : 0.0018);
  float caAmt = caBase + caNitro + uGlitch * 0.014 + uStaticFill * 0.022;
  vec2 dir = (sampleUv - 0.5) * caAmt;

  vec3 col;
  if (caAmt > 0.0001) {
    col.r = texture2D(uTex, clamp(sampleUv + dir, 0.0, 1.0)).r;
    col.g = texture2D(uTex, sampleUv).g;
    col.b = texture2D(uTex, clamp(sampleUv - dir, 0.0, 1.0)).b;
  } else {
    col = texture2D(uTex, sampleUv).rgb;
  }

  vec2 crtRes = min(uSourceSize, vec2(640.0, 360.0));

  if (uMode == 2) {
    // Subtle phosphor bloom / halation (4-tap glow locked to virtual 640x360)
    vec2 px = 1.5 / crtRes;
    vec3 blur =
      texture2D(uTex, clamp(sampleUv + vec2( px.x, 0.0), 0.0, 1.0)).rgb +
      texture2D(uTex, clamp(sampleUv + vec2(-px.x, 0.0), 0.0, 1.0)).rgb +
      texture2D(uTex, clamp(sampleUv + vec2(0.0,  px.y), 0.0, 1.0)).rgb +
      texture2D(uTex, clamp(sampleUv + vec2(0.0, -px.y), 0.0, 1.0)).rgb;
    blur *= 0.25;
    float lum = dot(blur, vec3(0.299, 0.587, 0.114));
    col += blur * smoothstep(0.45, 1.0, lum) * 0.22;

    // Optional horizontal scanlines locked cleanly to avoid curved-sky moire
    if (uScanlines > 0.5) {
      float scan = sin(vUv.y * crtRes.y * 3.14159265 * 2.0);
      col *= 0.90 + 0.10 * (0.5 + 0.5 * scan);
    }

    // Subtle RGB phosphor aperture grille shadow mask (virtual 640p triad pitch)
    float triad = mod(floor(vUv.x * crtRes.x * 3.0), 3.0);
    vec3 mask = vec3(
      triad < 1.0 ? 1.04 : 0.92,
      (triad >= 1.0 && triad < 2.0) ? 1.04 : 0.92,
      triad >= 2.0 ? 1.04 : 0.92
    );
    col *= mask;

    // Gentle vignette & faint CRT flicker
    vec2 vigUv = uv * (1.0 - uv.yx);
    float vig = pow(vigUv.x * vigUv.y * 16.0, 0.16);
    float flicker = 0.988 + 0.012 * sin(uTime * 19.0);
    col *= vig * flicker * 1.05;

    if (useCurve) {
      col *= roundedMask(uv);
    }
  } else if (uMode == 1) {
    // SOFT mode: optional light scanlines locked to virtual 360p + gentle vignette
    if (uScanlines > 0.5) {
      float scan = sin(uv.y * crtRes.y * 3.14159265 * 2.0);
      col *= 0.93 + 0.07 * (0.5 + 0.5 * scan);
    }
    vec2 vigUv = uv * (1.0 - uv.yx);
    float vig = pow(vigUv.x * vigUv.y * 18.0, 0.10);
    col *= vig * 1.02;

    if (useCurve) {
      col *= roundedMask(uv);
    }
  }

  // Sparse VHS / CRT interference snow lines on collision glitch
  if (uGlitch > 0.01 || uStaticFill > 0.01) {
    vec2 snowCell = floor(vUv * vec2(320.0, 180.0)) + floor(uTime * 30.0) * 13.7;
    float snow = hash12(snowCell);
    float lineNoise = hash12(vec2(floor(vUv.y * 90.0), floor(uTime * 24.0)));
    float snowAmt = uGlitch * 0.24 * (0.4 + 0.6 * step(0.65, lineNoise));
    col = mix(col, vec3(snow), clamp(snowAmt, 0.0, 0.35));
  }

  // Pulsing crimson blood-red vignette (ARCADE mode only!)
  if (uBlood > 0.01) {
    float dist = length((uv - 0.5) * vec2(1.15, 1.35));
    float pulse = 0.88 + 0.12 * sin(uTime * 11.0);
    float bloodMask = smoothstep(0.32, 0.88, dist) * uBlood * pulse;
    col = mix(col, vec3(0.68, 0.02, 0.05), clamp(bloodMask * 0.78, 0.0, 0.82));
  }

  // Full-screen TV static snow takeover on HP == 0 Game Over
  if (uStaticFill > 0.01) {
    vec2 cell = floor(vUv * vec2(320.0, 180.0)) + floor(uTime * 42.0) * 17.3;
    float sR = hash12(cell);
    float sG = hash12(cell + 19.1);
    float sB = hash12(cell + 37.7);
    float syncBar = smoothstep(0.08, 0.0, abs(fract(uv.y - uTime * 1.4) - 0.5));
    vec3 staticCol = mix(vec3(sR), vec3(sR, sG, sB), 0.28) * (0.85 + 0.25 * syncBar);
    staticCol += vec3(0.18, 0.0, 0.02) * syncBar;
    col = mix(col, clamp(staticCol, 0.0, 1.0), clamp(uStaticFill * 0.96, 0.0, 0.96));
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const msg = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`CRT shader compile error: ${msg}`);
  }
  return shader;
}

export class CRTRenderer {
  constructor(displayCanvas, sourceCanvas) {
    this.displayCanvas = displayCanvas;
    this.sourceCanvas = sourceCanvas;
    this.mode = 'ARCADE';
    this.scanlines = true;
    this.curvature = true;
    this.useWebGL = false;
    this.gl = null;
    this.ctx2d = null;
    this.program = null;
    this.tex = null;
    this.texInitialized = false;
    this.texW = 0;
    this.texH = 0;
    this.uniforms = {};

    this._initWebGL();
    this._syncShellClass();
  }

  _initWebGL() {
    const opts = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    };

    let gl = null;
    try {
      gl = this.displayCanvas.getContext('webgl2', opts) ||
           this.displayCanvas.getContext('webgl', opts) ||
           this.displayCanvas.getContext('experimental-webgl', opts);
    } catch {
      gl = null;
    }

    if (!gl) {
      this._initFallback2D();
      return;
    }

    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(`CRT program link error: ${gl.getProgramInfoLog(program)}`);
      }
      gl.useProgram(program);

      // Fullscreen quad vertices: (x, y, u, v)
      const quad = new Float32Array([
        -1, -1, 0, 0,
         1, -1, 1, 0,
        -1,  1, 0, 1,
         1,  1, 1, 1,
      ]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

      const posLoc = gl.getAttribLocation(program, 'aPos');
      const uvLoc = gl.getAttribLocation(program, 'aUv');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      this.gl = gl;
      this.program = program;
      this.tex = tex;
      this.buffer = buf;
      this.uniforms = {
        uTex: gl.getUniformLocation(program, 'uTex'),
        uTime: gl.getUniformLocation(program, 'uTime'),
        uMode: gl.getUniformLocation(program, 'uMode'),
        uScanlines: gl.getUniformLocation(program, 'uScanlines'),
        uCurvature: gl.getUniformLocation(program, 'uCurvature'),
        uNitro: gl.getUniformLocation(program, 'uNitro'),
        uBlood: gl.getUniformLocation(program, 'uBlood'),
        uGlitch: gl.getUniformLocation(program, 'uGlitch'),
        uStaticFill: gl.getUniformLocation(program, 'uStaticFill'),
        uSourceSize: gl.getUniformLocation(program, 'uSourceSize'),
      };

      gl.uniform1i(this.uniforms.uTex, 0);
      gl.uniform2f(
        this.uniforms.uSourceSize,
        this.sourceCanvas.width || INTERNAL_WIDTH,
        this.sourceCanvas.height || INTERNAL_HEIGHT
      );

      this.useWebGL = true;
      this.setSettings({
        mode: this.mode,
        scanlines: this.scanlines,
        curvature: this.curvature,
      });
    } catch {
      this._initFallback2D();
    }
  }

  _initFallback2D() {
    this.useWebGL = false;
    this.gl = null;
    this.ctx2d = this.displayCanvas.getContext('2d');
    if (this.ctx2d) {
      this.ctx2d.imageSmoothingEnabled = false;
    }
  }

  _syncShellClass() {
    const shell = this.displayCanvas && this.displayCanvas.parentElement;
    if (shell && shell.classList) {
      shell.classList.toggle('crt-off', this.mode === 'OFF');
    }
  }

  setMode(mode) {
    this.setSettings({ mode });
  }

  setSettings({ mode, scanlines, curvature } = {}) {
    if (mode !== undefined) {
      const normalized = String(mode || 'ARCADE').toUpperCase();
      this.mode = (normalized === 'OFF' || normalized === 'SOFT' || normalized === 'ARCADE')
        ? normalized
        : 'ARCADE';
    }
    if (scanlines !== undefined) {
      this.scanlines = Boolean(scanlines);
    }
    if (curvature !== undefined) {
      this.curvature = Boolean(curvature);
    }

    if (this.useWebGL && this.gl) {
      const gl = this.gl;
      const filter = this.mode === 'OFF' ? gl.NEAREST : gl.LINEAR;
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    }

    this._syncShellClass();
  }

  render(timeSec = 0, nitroIntensity = 0, fx = null) {
    const cw = this.displayCanvas.width;
    const ch = this.displayCanvas.height;
    const sw = this.sourceCanvas.width || INTERNAL_WIDTH;
    const sh = this.sourceCanvas.height || INTERNAL_HEIGHT;
    const blood = fx ? Math.max(0, Math.min(1, fx.blood || 0)) : 0;
    const glitch = fx ? Math.max(0, Math.min(1, fx.glitch || 0)) : 0;
    const staticFill = fx ? Math.max(0, Math.min(1, fx.staticFill || 0)) : 0;

    if (!this.useWebGL || !this.gl) {
      const ctx = this.ctx2d;
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.sourceCanvas, 0, 0, cw, ch);
      if (this.mode !== 'OFF' && this.scanlines) {
        ctx.fillStyle = this.mode === 'ARCADE' ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.1)';
        const step = Math.max(2, Math.round(ch / 360));
        for (let y = 0; y < ch; y += step) {
          ctx.fillRect(0, y, cw, Math.max(1, Math.floor(step / 2)));
        }
      }
      if (blood > 0.01) {
        const g = ctx.createRadialGradient(cw * 0.5, ch * 0.5, cw * 0.18, cw * 0.5, ch * 0.5, cw * 0.62);
        g.addColorStop(0, 'rgba(170, 5, 12, 0)');
        g.addColorStop(1, `rgba(170, 5, 12, ${(blood * 0.72).toFixed(3)})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, cw, ch);
      }
      if (glitch > 0.01 || staticFill > 0.01) {
        const bars = Math.max(2, Math.round((glitch + staticFill * 2) * 18));
        for (let i = 0; i < bars; i++) {
          const gy = Math.random() * ch;
          const gh = 2 + Math.random() * (staticFill > 0.2 ? 12 : 4);
          ctx.fillStyle = `rgba(255,255,255,${(glitch * 0.14 + staticFill * 0.45).toFixed(3)})`;
          ctx.fillRect(0, gy, cw, gh);
        }
      }
      return;
    }

    const gl = this.gl;
    gl.viewport(0, 0, cw, ch);
    gl.useProgram(this.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    if (!this.texInitialized || this.texW !== sw || this.texH !== sh) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.sourceCanvas);
      this.texInitialized = true;
      this.texW = sw;
      this.texH = sh;
    } else {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.sourceCanvas);
    }

    const modeInt = this.mode === 'OFF' ? 0 : (this.mode === 'SOFT' ? 1 : 2);
    gl.uniform1i(this.uniforms.uMode, modeInt);
    gl.uniform1f(this.uniforms.uScanlines, (this.mode !== 'OFF' && this.scanlines) ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uCurvature, (this.mode !== 'OFF' && this.curvature) ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uTime, timeSec);
    gl.uniform1f(this.uniforms.uNitro, Math.max(0, Math.min(1, nitroIntensity)));
    gl.uniform1f(this.uniforms.uBlood, blood);
    gl.uniform1f(this.uniforms.uGlitch, glitch);
    gl.uniform1f(this.uniforms.uStaticFill, staticFill);
    gl.uniform2f(this.uniforms.uSourceSize, sw, sh);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose() {
    if (this.useWebGL && this.gl) {
      const gl = this.gl;
      if (this.tex) gl.deleteTexture(this.tex);
      if (this.buffer) gl.deleteBuffer(this.buffer);
      if (this.program) gl.deleteProgram(this.program);
      this.gl = null;
      this.useWebGL = false;
    }
  }
}
