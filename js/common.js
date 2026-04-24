/* =========================================================
   Common Utilities
   Used by all interactive labs
   ========================================================= */

/* ---------- DOM helpers ---------- */

const $ = (selector, root = document) => root.querySelector(selector);

const $$ = (selector, root = document) =>
  Array.from(root.querySelectorAll(selector));

/* ---------- Number helpers ---------- */

const fmt = (x, n = 5) => {
  const num = Number(x);

  if (!Number.isFinite(num)) return String(x);

  return num
    .toFixed(n)
    .replace(/\.?0+$/, "");
};

const clamp = (v, a, b) => {
  const num = Number(v);

  if (!Number.isFinite(num)) return a;

  return Math.max(a, Math.min(b, num));
};

const lerp = (a, b, t) => a + (b - a) * t;

const mapRange = (v, inMin, inMax, outMin, outMax) => {
  if (Math.abs(inMax - inMin) < 1e-12) return outMin;

  const t = (v - inMin) / (inMax - inMin);

  return outMin + t * (outMax - outMin);
};

const nearlyEqual = (a, b, eps = 1e-9) =>
  Math.abs(a - b) < eps;

/* ---------- UI helpers ---------- */

function toast(msg, duration = 2400) {
  const t = $("#toast");

  if (!t) return;

  t.textContent = msg;
  t.style.display = "block";
  t.classList.add("show");

  clearTimeout(window.__toastTimer);

  window.__toastTimer = setTimeout(() => {
    t.classList.remove("show");
    t.style.display = "none";
  }, duration);
}

/* ---------- Canvas helpers ---------- */

function ctx2(id) {
  const canvas = document.getElementById(id);

  if (!canvas) {
    throw new Error(`Canvas element #${id} was not found.`);
  }

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error(`Cannot get 2D context from canvas #${id}.`);
  }

  return ctx;
}

function clear(ctx, background = null) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  ctx.clearRect(0, 0, w, h);

  if (background) {
    ctx.save();
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function grid(ctx, options = {}) {
  /*
    Compatible usage:
    grid(ctx, 60)

    New usage:
    grid(ctx, {
      padding: 60,
      step: 60,
      color: "rgba(160,180,220,.12)",
      top: 25,
      bottom: 60,
      left: 60,
      right: 60
    })
  */

  if (typeof options === "number") {
    options = { padding: options };
  }

  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  const padding = options.padding ?? 50;
  const step = options.step ?? 60;

  const left = options.left ?? padding;
  const right = options.right ?? padding;
  const top = options.top ?? 25;
  const bottom = options.bottom ?? padding;

  const color = options.color ?? "rgba(160,180,220,.12)";
  const width = options.width ?? 1;

  ctx.save();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;

  for (let x = left; x <= w - right; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, h - bottom);
    ctx.stroke();
  }

  for (let y = top; y <= h - bottom; y += step) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(w - right, y);
    ctx.stroke();
  }

  ctx.restore();
}

function line(ctx, x1, y1, x2, y2, color = "#eaf0ff", width = 2, dash = []) {
  ctx.save();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash(dash);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.restore();
}

function polyline(ctx, points, color = "#eaf0ff", width = 2, dash = []) {
  if (!points || points.length < 2) return;

  ctx.save();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash(dash);

  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);

  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }

  ctx.stroke();

  ctx.restore();
}

function circle(ctx, x, y, r, color = "#eaf0ff", options = {}) {
  ctx.save();

  if (options.shadow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = options.shadow;
  }

  ctx.fillStyle = color;

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (options.stroke) {
    ctx.strokeStyle = options.stroke;
    ctx.lineWidth = options.strokeWidth ?? 2;
    ctx.stroke();
  }

  ctx.restore();
}

function ring(ctx, x, y, r, color = "#eaf0ff", width = 2) {
  ctx.save();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function text(
  ctx,
  content,
  x,
  y,
  color = "#eaf0ff",
  size = 14,
  align = "left",
  options = {}
) {
  ctx.save();

  ctx.fillStyle = color;
  ctx.font = `${options.weight ?? 400} ${size}px ${options.font ?? "Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"}`;
  ctx.textAlign = align;
  ctx.textBaseline = options.baseline ?? "alphabetic";

  ctx.fillText(String(content), x, y);

  ctx.restore();
}

function drawArrow(
  ctx,
  x1,
  y1,
  x2,
  y2,
  color = "#ffd45a",
  width = 3,
  headSize = 12
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);

  line(ctx, x1, y1, x2, y2, color, width);

  ctx.save();

  ctx.fillStyle = color;

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headSize * Math.cos(angle - Math.PI / 6),
    y2 - headSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - headSize * Math.cos(angle + Math.PI / 6),
    y2 - headSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function rect(ctx, x, y, w, h, color = "#eaf0ff") {
  ctx.save();

  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);

  ctx.restore();
}

function roundRectFill(ctx, x, y, w, h, r = 16, color = "#eaf0ff") {
  ctx.save();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();

  ctx.restore();
}

function roundRectStroke(
  ctx,
  x,
  y,
  w,
  h,
  r = 16,
  color = "rgba(255,255,255,.25)",
  width = 1
) {
  ctx.save();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();

  ctx.restore();
}

/* ---------- Canvas roundRect polyfill ---------- */

if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    let radius;

    if (typeof r === "number") {
      radius = {
        tl: r,
        tr: r,
        br: r,
        bl: r
      };
    } else {
      radius = {
        tl: r?.tl ?? 0,
        tr: r?.tr ?? 0,
        br: r?.br ?? 0,
        bl: r?.bl ?? 0
      };
    }

    const maxR = Math.min(Math.abs(w), Math.abs(h)) / 2;

    radius.tl = Math.min(radius.tl, maxR);
    radius.tr = Math.min(radius.tr, maxR);
    radius.br = Math.min(radius.br, maxR);
    radius.bl = Math.min(radius.bl, maxR);

    this.beginPath();

    this.moveTo(x + radius.tl, y);
    this.lineTo(x + w - radius.tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + radius.tr);

    this.lineTo(x + w, y + h - radius.br);
    this.quadraticCurveTo(x + w, y + h, x + w - radius.br, y + h);

    this.lineTo(x + radius.bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - radius.bl);

    this.lineTo(x, y + radius.tl);
    this.quadraticCurveTo(x, y, x + radius.tl, y);

    this.closePath();

    return this;
  };
}