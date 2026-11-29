import React, { useEffect, useRef, useState } from 'react';

/**
 * ScrollGradientReveal — a scroll-driven "rising hill" WebGL gradient effect.
 * Faithful implementation of Cycloto's ScrollGradientReveal for React/Vite.
 * As the user scrolls, a soft hill of luminous gradient colors rises up from the bottom of the screen.
 */

const MAX_COLORS = 8;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const revealOf = (raw: number, direct = false) => (direct ? clamp01(raw) : clamp01(raw / 0.85));

let colorCtx: CanvasRenderingContext2D | null = null;

function toRGB(input: string): [number, number, number] {
  let str = (input || '#000').trim();
  const varMatch = str.match(/^var\([^,]+,\s*(.+)\)$/);
  if (varMatch) str = varMatch[1];
  if (typeof document !== 'undefined') {
    if (!colorCtx) {
      const c = document.createElement('canvas');
      colorCtx = c.getContext('2d');
    }
    if (colorCtx) {
      colorCtx.fillStyle = '#000';
      colorCtx.fillStyle = str;
      str = String(colorCtx.fillStyle);
    }
  }
  if (str[0] === '#') {
    const n = parseInt(str.slice(1, 7), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const nums = str.match(/[\d.]+/g);
  if (nums && nums.length >= 3) {
    return [+nums[0] / 255, +nums[1] / 255, +nums[2] / 255];
  }
  return [0, 0, 0];
}

function staticBackground(
  colors: string[],
  p: number,
  amp: number,
  width: number,
  center: number,
  softness: number
) {
  const band = Math.max(0.02, softness);
  const g = clamp01(p / 0.5);
  const grow = 1 - (1 - g) * (1 - g);
  let rise = p * p * (3 - 2 * p);
  rise = Math.pow(rise, 1.35);
  const base = rise * (1 + band + 0.02);
  const peak = base + amp * grow;
  const n = colors.length;
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

  const linStops = colors
    .map((c, i) => ({ c, y: base - (i / (n - 1)) * band }))
    .reverse()
    .map((s) => `${s.c} ${pct(s.y)}`)
    .join(', ');
  const linear = `linear-gradient(to top, ${linStops})`;
  if (peak <= 0.001 || amp * grow <= 0.001) return linear;

  const hillStops = colors
    .map((c, i) => ({ c, r: Math.max(0, (peak - (i / (n - 1)) * band) / peak) }))
    .reverse()
    .map((s) => `${s.c} ${pct(s.r)}`)
    .join(', ');
  const radial = `radial-gradient(ellipse ${pct(Math.max(0.05, width * 1.6))} ${pct(
    peak
  )} at ${pct(center)} 100%, ${hillStops}, transparent 100%)`;
  return `${radial}, ${linear}`;
}

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uP;
uniform vec3 uCol[${MAX_COLORS}];
uniform float uCount;
uniform float uAmp;
uniform float uWidth;
uniform float uCenter;
uniform float uBand;
uniform float uGrain;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 ramp(float t) {
    float seg = t * (uCount - 1.0);
    vec3 c = uCol[0];
    if (uCount > 1.0) c = mix(c, uCol[1], clamp(seg - 0.0, 0.0, 1.0));
    if (uCount > 2.0) c = mix(c, uCol[2], clamp(seg - 1.0, 0.0, 1.0));
    if (uCount > 3.0) c = mix(c, uCol[3], clamp(seg - 2.0, 0.0, 1.0));
    if (uCount > 4.0) c = mix(c, uCol[4], clamp(seg - 3.0, 0.0, 1.0));
    if (uCount > 5.0) c = mix(c, uCol[5], clamp(seg - 4.0, 0.0, 1.0));
    if (uCount > 6.0) c = mix(c, uCol[6], clamp(seg - 5.0, 0.0, 1.0));
    if (uCount > 7.0) c = mix(c, uCol[7], clamp(seg - 6.0, 0.0, 1.0));
    return c;
}

void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float p = clamp(uP, 0.0, 1.0);

    // Smooth eased growth
    float g = clamp(p / 0.5, 0.0, 1.0);
    float grow = 1.0 - (1.0 - g) * (1.0 - g);

    float rise = p * p * (3.0 - 2.0 * p);
    rise = pow(rise, 1.25);

    // Wide, majestic horizon curve
    float a = (uv.x - uCenter) / max(uWidth, 0.01);
    float bell = exp(-a * a);

    // Broad atmospheric edge
    float edge = rise * (1.0 + uBand * 0.6) + uAmp * grow * bell;

    // Soft feathered distance metric with smoothstep
    float dist = (edge - uv.y) / max(uBand, 0.001);
    float t = clamp(dist, 0.0, 1.0);
    t = smoothstep(0.0, 1.0, t);
    vec3 col = ramp(t);

    col += (hash(gl_FragCoord.xy + fract(uP * 97.0)) - 0.5) * (uGrain / 255.0);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export interface ScrollGradientRevealProps {
  beforeColor?: string;
  gradientColors?: string[];
  afterColor?: string;
  scrollLength?: number;
  waveHeight?: number;
  waveWidth?: number;
  waveCenter?: number;
  softness?: number;
  grain?: number;
  smoothness?: number;
  children?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  style?: React.CSSProperties;
  sticky?: boolean;
  fixed?: boolean;
}

export const ScrollGradientReveal: React.FC<ScrollGradientRevealProps> = ({
  beforeColor = '#000000',
  gradientColors = ['#020617', '#06162d', '#0c2850', '#0284c7', '#38bdf8', '#0284c7', '#082144', '#040f20'],
  afterColor = '#030712',
  scrollLength = 1.3,
  waveHeight = 0.45,
  waveWidth = 0.95,
  waveCenter = 0.5,
  softness = 0.65,
  grain = 4,
  smoothness = 0.12,
  children,
  className = '',
  containerClassName = '',
  style = {},
  sticky = true,
  fixed = true,
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0);
  const [webgl, setWebgl] = useState(true);

  const settings = useRef({
    beforeColor,
    gradientColors,
    afterColor,
    scrollLength,
    waveHeight,
    waveWidth,
    waveCenter,
    softness,
    grain,
    smoothness,
  });

  settings.current = {
    beforeColor,
    gradientColors,
    afterColor,
    scrollLength,
    waveHeight,
    waveWidth,
    waveCenter,
    softness,
    grain,
    smoothness,
  };

  const colors = [beforeColor, ...(gradientColors || []).slice(0, MAX_COLORS - 2), afterColor];
  const colorKey = colors.join('|');

  const gl = useRef<{
    ctx: WebGLRenderingContext;
    u: Record<string, WebGLUniformLocation | null>;
  } | null>(null);

  const target = useRef(0);
  const shown = useRef(0);
  const colorData = useRef(new Float32Array(MAX_COLORS * 3));
  const colorCount = useRef(colors.length);
  const drawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const data = new Float32Array(MAX_COLORS * 3);
    colors.forEach((c, i) => data.set(toRGB(c), i * 3));
    colorData.current = data;
    colorCount.current = colors.length;
    drawRef.current();
  }, [colorKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = (canvas.getContext('webgl2', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
    }) || canvas.getContext('webgl', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
    }) || canvas.getContext('experimental-webgl', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
    })) as WebGLRenderingContext | null;

    if (!ctx) {
      setWebgl(false);
      return;
    }

    const make = (type: number, src: string) => {
      const s = ctx.createShader(type);
      if (!s) return null;
      ctx.shaderSource(s, src);
      ctx.compileShader(s);
      if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) {
        console.warn('WebGL shader compilation failed:', ctx.getShaderInfoLog(s));
        ctx.deleteShader(s);
        return null;
      }
      return s;
    };

    const prog = ctx.createProgram();
    if (!prog) {
      setWebgl(false);
      return;
    }

    const vs = make(ctx.VERTEX_SHADER, VERT);
    const fs = make(ctx.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      setWebgl(false);
      return;
    }

    ctx.attachShader(prog, vs);
    ctx.attachShader(prog, fs);
    ctx.linkProgram(prog);

    if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
      setWebgl(false);
      return;
    }

    ctx.useProgram(prog);

    const buf = ctx.createBuffer();
    ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);

    const loc = ctx.getAttribLocation(prog, 'aPos');
    ctx.enableVertexAttribArray(loc);
    ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);

    const names = ['uRes', 'uP', 'uCol', 'uCount', 'uAmp', 'uWidth', 'uCenter', 'uBand', 'uGrain'];
    const u: Record<string, WebGLUniformLocation | null> = {};
    names.forEach((n) => {
      u[n] = ctx.getUniformLocation(prog, n);
    });

    gl.current = { ctx, u };

    const draw = () => {
      const g = gl.current;
      if (!g || !canvas) return;
      const s = settings.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      g.ctx.viewport(0, 0, w, h);
      if (g.u.uRes) g.ctx.uniform2f(g.u.uRes, w, h);
      if (g.u.uP) g.ctx.uniform1f(g.u.uP, revealOf(shown.current));
      if (g.u.uCol) g.ctx.uniform3fv(g.u.uCol, colorData.current);
      if (g.u.uCount) g.ctx.uniform1f(g.u.uCount, colorCount.current);
      if (g.u.uAmp) g.ctx.uniform1f(g.u.uAmp, s.waveHeight);
      if (g.u.uWidth) g.ctx.uniform1f(g.u.uWidth, s.waveWidth);
      if (g.u.uCenter) g.ctx.uniform1f(g.u.uCenter, s.waveCenter);
      if (g.u.uBand) g.ctx.uniform1f(g.u.uBand, Math.max(0.02, s.softness));
      if (g.u.uGrain) g.ctx.uniform1f(g.u.uGrain, s.grain);

      g.ctx.drawArrays(g.ctx.TRIANGLES, 0, 3);
    };

    drawRef.current = draw;
    draw();

    const ro = new ResizeObserver(() => draw());
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      drawRef.current = () => {};
      gl.current = null;
      const lose = ctx.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    };
  }, []);

  useEffect(() => {
    drawRef.current();
  });

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;

    const read = () => {
      if (fixed) {
        const scrollY = window.scrollY || window.pageYOffset || 0;
        const revealRange = Math.max(300, window.innerHeight * (scrollLength || 1.3));
        target.current = clamp01(scrollY / revealRange);
      } else {
        const outer = outerRef.current;
        if (!outer) return;
        const rect = outer.getBoundingClientRect();
        const total = rect.height - window.innerHeight;
        target.current = total > 0 ? clamp01(-rect.top / total) : 0;
      }
    };

    const tick = () => {
      raf = 0;
      const s = settings.current;
      const k = reduce ? 1 : 1 - clamp01(s.smoothness) * 0.9;
      const diff = target.current - shown.current;
      shown.current = Math.abs(diff) < 5e-4 ? target.current : shown.current + diff * k;
      drawRef.current();
      setProgress(shown.current);
      if (shown.current !== target.current) {
        raf = requestAnimationFrame(tick);
      }
    };

    const kick = () => {
      if (!visible) return;
      read();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    let io: IntersectionObserver | null = null;
    if (!fixed && outerRef.current) {
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) kick();
      });
      io.observe(outerRef.current);
    }

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    read();
    shown.current = target.current;
    tick();

    return () => {
      if (io) io.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [fixed, scrollLength]);

  const reveal = revealOf(progress);

  if (fixed) {
    return (
      <div
        className={`fixed inset-0 w-full h-full pointer-events-none z-0 overflow-hidden ${containerClassName} ${className}`}
        style={{
          background: beforeColor,
          ...style,
        }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full block pointer-events-none"
          style={{ display: webgl ? 'block' : 'none' }}
        />
        {!webgl && (
          <div
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              background: staticBackground(
                colors,
                reveal,
                waveHeight,
                waveWidth,
                waveCenter,
                softness
              ),
            }}
          />
        )}
        {children}
      </div>
    );
  }

  return (
    <div
      ref={outerRef}
      className={`relative w-full ${containerClassName}`}
      style={{
        height: `${Math.max(1.2, scrollLength) * 100}vh`,
        ...style,
      }}
    >
      <div
        className={`w-full overflow-hidden ${
          sticky ? 'sticky top-0 h-screen' : 'relative h-full'
        } ${className}`}
        style={{
          background: beforeColor,
        }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ display: webgl ? 'block' : 'none' }}
        />
        {!webgl && (
          <div
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              background: staticBackground(
                colors,
                reveal,
                waveHeight,
                waveWidth,
                waveCenter,
                softness
              ),
            }}
          />
        )}
        {children}
      </div>
    </div>
  );
};

export default ScrollGradientReveal;
