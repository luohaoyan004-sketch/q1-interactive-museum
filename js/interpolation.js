/* =========================================================
   Interpolation Lab
   Lagrange Interpolation vs Least Squares
   ========================================================= */

let ptsBase = [
  { x: 100, y: 340 },
  { x: 220, y: 230 },
  { x: 350, y: 285 },
  { x: 520, y: 145 },
  { x: 710, y: 260 }
];

let pts = [];
let drag = -1;
let hasOutlier = false;

/* ---------- data helpers ---------- */

function getDisplayPts() {
  const noise = +$("#intNoise").value || 0;

  return pts.map((p, i) => ({
    x: p.x,
    y: p.y + Math.sin(i * 2.1) * noise,
    baseY: p.y,
    isOutlier: p.isOutlier || false
  }));
}

/*
  Lagrange interpolation:
  P(x) = Σ y_i L_i(x)

  它一定穿过所有采样点。
*/
function lagAt(x, data = getDisplayPts()) {
  if (data.length === 0) return 0;

  let y = 0;

  for (let i = 0; i < data.length; i++) {
    let L = 1;

    for (let j = 0; j < data.length; j++) {
      if (i !== j) {
        const den = data[i].x - data[j].x;
        L *= (x - data[j].x) / (Math.abs(den) < 1e-9 ? 1e-9 : den);
      }
    }

    y += data[i].y * L;
  }

  return y;
}

/*
  Least squares linear fit:
  y = ax + b

  它不一定穿过所有点，而是最小化 Σ error²。
*/
function lsFit(data = getDisplayPts()) {
  const n = data.length;

  if (n === 0) return { a: 0, b: 0 };

  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;

  data.forEach(p => {
    sx += p.x;
    sy += p.y;
    sxx += p.x * p.x;
    sxy += p.x * p.y;
  });

  const den = n * sxx - sx * sx;

  if (Math.abs(den) < 1e-9) {
    return {
      a: 0,
      b: sy / n
    };
  }

  const a = (n * sxy - sx * sy) / den;
  const b = (sy - a * sx) / n;

  return { a, b };
}

function rmseLS(data = getDisplayPts()) {
  if (data.length === 0) return 0;

  const f = lsFit(data);

  const mse =
    data.reduce((sum, p) => {
      const pred = f.a * p.x + f.b;
      return sum + (p.y - pred) ** 2;
    }, 0) / data.length;

  return Math.sqrt(mse);
}

function interpolationSeeText(show, data) {
  if (show === "lag") {
    return "紫色 Lagrange 曲线会穿过每一个点；点越多或异常点越极端，曲线越容易剧烈摆动。";
  }

  if (show === "ls") {
    return "绿色 Least Squares 直线不要求穿过每个点，而是寻找整体趋势，使误差平方和最小。";
  }

  return "紫色表示严格插值，绿色表示趋势拟合。一个追求“全部穿过”，一个追求“整体误差最小”。";
}

/* ---------- main update ---------- */

function updateInterp() {
  const noise = +$("#intNoise").value || 0;
  const show = $("#intShow").value;

  $("#intNoiseL").textContent = fmt(noise, 0);

  const data = getDisplayPts();

  const ctx = ctx2("intCanvas");
  clear(ctx);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  grid(ctx, 50);

  drawInterpAxes(ctx, W, H);
  drawInterpTitle(ctx, show, noise);

  if ((show === "both" || show === "lag") && data.length > 1) {
    drawLagrangeCurve(ctx, data, W, H);
  }

  if (show === "both" || show === "ls") {
    drawLeastSquaresLine(ctx, data, W, H);
  }

  drawInterpPoints(ctx, data);
  drawNoiseGhosts(ctx, data);

  updateInterpStats(show, data);
}

/* ---------- drawing ---------- */

function drawInterpAxes(ctx, W, H) {
  const p = 55;

  line(ctx, p, H - p, W - p, H - p, "rgba(255,255,255,.16)", 1.5);
  line(ctx, p, p, p, H - p, "rgba(255,255,255,.16)", 1.5);

  text(ctx, "x", W - p + 18, H - p + 4, "rgba(234,240,255,.7)", 13);
  text(ctx, "y", p - 5, p - 18, "rgba(234,240,255,.7)", 13, "center");
}

function drawInterpTitle(ctx, show, noise) {
  let title = "Interpolation vs Least Squares";

  if (show === "lag") title = "Lagrange Interpolation：严格穿过所有点";
  if (show === "ls") title = "Least Squares：拟合整体趋势";
  if (show === "both") title = "Purple = Lagrange，Green = Least Squares";

  text(ctx, title, 60, 42, "#ffd45a", 17);

  const sub =
    noise > 0
      ? `Noise = ${fmt(noise, 0)}：黄色点显示加入噪声后的观测值。`
      : "拖动黄色点观察：插值曲线和趋势线如何变化。";

  text(ctx, sub, 60, 68, "rgba(234,240,255,.68)", 13);
}

function drawLagrangeCurve(ctx, data, W, H) {
  ctx.save();

  ctx.strokeStyle = "#a98bff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();

  let started = false;

  for (let x = 55; x <= W - 55; x += 2) {
    const y = lagAt(x, data);

    /*
      Lagrange 高阶多项式可能在边缘剧烈发散。
      超出画布太多就断开，避免一条竖线穿屏。
    */
    if (Number.isFinite(y) && y > -250 && y < H + 250) {
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    } else {
      started = false;
    }
  }

  ctx.stroke();
  ctx.restore();

  text(ctx, "Lagrange：P(x) 必须穿过所有采样点", 60, 94, "rgba(169,139,255,.82)", 13);
}

function drawLeastSquaresLine(ctx, data, W, H) {
  const f = lsFit(data);

  const x0 = 55;
  const x1 = W - 55;

  const y0 = f.a * x0 + f.b;
  const y1 = f.a * x1 + f.b;

  line(ctx, x0, y0, x1, y1, "#5ee38a", 3, [10, 7]);

  text(ctx, "Least Squares：最小化 Σ error²，不一定穿过点", 60, 116, "rgba(94,227,138,.85)", 13);

  /*
    误差残差线：点到拟合线的竖直距离。
  */
  data.forEach(p => {
    const yFit = f.a * p.x + f.b;

    line(
      ctx,
      p.x,
      p.y,
      p.x,
      yFit,
      "rgba(94,227,138,.25)",
      1.5,
      [4, 4]
    );
  });
}

function drawInterpPoints(ctx, data) {
  data.forEach((p, i) => {
    const color = p.isOutlier ? "#ff6e86" : "#ffd45a";
    const r = drag === i ? 12 : 8;

    circle(ctx, p.x, p.y, r, color, {
      shadow: drag === i ? 14 : 7,
      stroke: "#061020",
      strokeWidth: 1.5
    });

    text(
      ctx,
      `P${i}`,
      p.x,
      p.y - 16,
      color,
      12,
      "center"
    );
  });
}

/*
  当 noise > 0 时，画出原始点到 noisy 点的偏移。
  这样用户能看懂 noise 不是永久改变原始数据。
*/
function drawNoiseGhosts(ctx, data) {
  const noise = +$("#intNoise").value || 0;

  if (noise === 0) return;

  data.forEach((p, i) => {
    const raw = pts[i];

    if (!raw) return;

    line(
      ctx,
      raw.x,
      raw.y,
      p.x,
      p.y,
      "rgba(255,212,90,.22)",
      1.5,
      [4, 4]
    );

    circle(ctx, raw.x, raw.y, 4, "rgba(255,255,255,.45)");
  });
}

/* ---------- stats ---------- */

function updateInterpStats(show, data) {
  const f = lsFit(data);
  const rmse = rmseLS(data);

  const see = $("#intSee");
  if (see) {
    see.textContent = interpolationSeeText(show, data);
  }

  $("#intStats").innerHTML = `
    <div class="stat">
      <small>points</small>
      <b>${data.length}</b>
    </div>

    <div class="stat">
      <small>purple</small>
      <b>passes all</b>
    </div>

    <div class="stat">
      <small>green</small>
      <b>trend</b>
    </div>

    <div class="stat">
      <small>LS slope</small>
      <b>${fmt(f.a, 4)}</b>
    </div>

    <div class="stat">
      <small>LS RMSE</small>
      <b>${fmt(rmse, 3)}</b>
    </div>

    <div class="stat">
      <small>outlier</small>
      <b>${hasOutlier ? "yes" : "no"}</b>
    </div>
  `;
}

/* ---------- actions ---------- */

function addOutlier() {
  if (hasOutlier) {
    toast("Outlier already exists.");
    return;
  }

  pts.push({
    x: 600,
    y: 60,
    isOutlier: true
  });

  hasOutlier = true;

  updateInterp();

  toast("已加入异常点：Lagrange 会更加敏感。");
}

function resetInterp() {
  pts = ptsBase.map(p => ({
    ...p,
    isOutlier: false
  }));

  hasOutlier = false;
  drag = -1;

  $("#intNoise").value = 0;

  updateInterp();
}

/* ---------- dragging ---------- */

(function initDrag() {
  const c = $("#intCanvas");

  function pos(e) {
    const r = c.getBoundingClientRect();

    return {
      x: (e.clientX - r.left) * c.width / r.width,
      y: (e.clientY - r.top) * c.height / r.height
    };
  }

  c.addEventListener("mousedown", e => {
    const m = pos(e);
    const data = getDisplayPts();

    drag = data.findIndex(p =>
      Math.hypot(p.x - m.x, p.y - m.y) < 18
    );

    updateInterp();
  });

  window.addEventListener("mousemove", e => {
    if (drag < 0) return;

    const m = pos(e);

    pts[drag] = {
      ...pts[drag],
      x: clamp(m.x, 60, c.width - 60),
      y: clamp(m.y, 40, c.height - 55)
    };

    updateInterp();
  });

  window.addEventListener("mouseup", () => {
    if (drag >= 0) {
      drag = -1;
      updateInterp();
    }
  });

  /*
    触控屏支持。
  */
  c.addEventListener("touchstart", e => {
    const touch = e.touches[0];
    if (!touch) return;

    const m = pos(touch);
    const data = getDisplayPts();

    drag = data.findIndex(p =>
      Math.hypot(p.x - m.x, p.y - m.y) < 22
    );

    updateInterp();

    e.preventDefault();
  }, { passive: false });

  window.addEventListener("touchmove", e => {
    if (drag < 0) return;

    const touch = e.touches[0];
    if (!touch) return;

    const m = pos(touch);

    pts[drag] = {
      ...pts[drag],
      x: clamp(m.x, 60, c.width - 60),
      y: clamp(m.y, 40, c.height - 55)
    };

    updateInterp();

    e.preventDefault();
  }, { passive: false });

  window.addEventListener("touchend", () => {
    if (drag >= 0) {
      drag = -1;
      updateInterp();
    }
  });
})();

/* ---------- event listeners ---------- */

$("#addOutlier").addEventListener("click", addOutlier);
$("#resetInterp").addEventListener("click", resetInterp);

["intShow", "intNoise"].forEach(id => {
  $("#" + id).addEventListener("input", updateInterp);
});

resetInterp();