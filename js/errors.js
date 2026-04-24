/* =========================================================
   Errors Lab
   Round-off Error vs Truncation Error
   ========================================================= */

/*
  模型：
  truncation error  ≈ C h²
  round-off error   ≈ ε · ops / h
  total error       ≈ C h² + ε · ops / h

  最佳 h：
  minimize E(h) = C h² + εops / h

  dE/dh = 2Ch - εops / h² = 0

  h* = (εops / 2C)^(1/3)
*/

function safePositive(v, fallback = 1) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return n;
}

function errData(logh = +$("#errH").value) {
  const h = 10 ** Number(logh);

  const epsPow = Number($("#errEps").value);
  const eps = 10 ** epsPow;

  const curv = safePositive($("#errCurv").value, 1);
  const ops = safePositive($("#errOps").value, 1);

  const trunc = curv * h * h;
  const round = eps * ops / h;
  const total = trunc + round;

  return {
    logh,
    h,
    eps,
    epsPow,
    curv,
    ops,
    trunc,
    round,
    total
  };
}

function errBest() {
  const eps = 10 ** Number($("#errEps").value);
  const curv = safePositive($("#errCurv").value, 1);
  const ops = safePositive($("#errOps").value, 1);

  return Math.pow((eps * ops) / (2 * curv), 1 / 3);
}

function errSeeMessage(d) {
  if (d.round > d.trunc * 1.4) {
    return "h 太小：round-off error 被放大，数值计算开始被舍入误差主导。";
  }

  if (d.trunc > d.round * 1.4) {
    return "h 太大：truncation error 太明显，近似本身太粗糙。";
  }

  return "平衡区域：round-off 和 truncation 接近，总误差通常较小。";
}

function updateErrors() {
  const d = errData();

  $("#errHL").textContent = fmt(d.h, 5);
  $("#errEpsL").textContent = "1e" + fmt(d.epsPow, 2);
  $("#errCurvL").textContent = fmt(d.curv, 2);
  $("#errOpsL").textContent = fmt(d.ops, 0);

  const ctx = ctx2("errCanvas");
  clear(ctx);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = 64;

  grid(ctx, 60);

  const xMin = -4;
  const xMax = 0;

  const xs = [];
  const vals = [];

  for (let i = 0; i <= 320; i++) {
    const logh = xMin + (xMax - xMin) * i / 320;
    xs.push(logh);
    vals.push(errData(logh));
  }

  /*
    使用 log y 轴。
    误差通常跨越几个数量级，如果用普通 y 轴，小误差区域会被压扁。
  */
  const allErrors = vals.flatMap(v => [v.round, v.trunc, v.total]);
  const positiveErrors = allErrors.filter(v => Number.isFinite(v) && v > 0);

  let yMinLog = Math.floor(Math.log10(Math.min(...positiveErrors))) - 0.3;
  let yMaxLog = Math.ceil(Math.log10(Math.max(...positiveErrors))) + 0.3;

  if (!Number.isFinite(yMinLog)) yMinLog = -8;
  if (!Number.isFinite(yMaxLog)) yMaxLog = 1;

  if (yMaxLog - yMinLog < 2) {
    yMaxLog += 1;
    yMinLog -= 1;
  }

  const X = logh => p + (logh - xMin) / (xMax - xMin) * (W - 2 * p);

  const Ylog = value => {
    const v = Math.max(value, 1e-300);
    const ly = Math.log10(v);
    return H - p - (ly - yMinLog) / (yMaxLog - yMinLog) * (H - 2 * p);
  };

  drawErrorAxes(ctx, W, H, p, X, Ylog, xMin, xMax, yMinLog, yMaxLog);

  drawErrorCurve(ctx, xs, vals, X, Ylog, "round", "#4cc6ff");
  drawErrorCurve(ctx, xs, vals, X, Ylog, "trunc", "#ff6e86");
  drawErrorCurve(ctx, xs, vals, X, Ylog, "total", "#5ee38a", 4);

  drawErrorRegions(ctx, W, H, p);
  drawBestH(ctx, X, Ylog, p, H);
  drawCurrentH(ctx, X, Ylog, d);

  drawErrorLegend(ctx, W, p);
  drawErrorFormula(ctx, p);

  updateErrorStats(d);
}

function drawErrorAxes(ctx, W, H, p, X, Ylog, xMin, xMax, yMinLog, yMaxLog) {
  line(ctx, p, H - p, W - p, H - p, "rgba(255,255,255,.18)", 1.5);
  line(ctx, p, p, p, H - p, "rgba(255,255,255,.18)", 1.5);

  /*
    x axis: log10(h)
  */
  for (let x = xMin; x <= xMax; x += 1) {
    const px = X(x);

    line(ctx, px, H - p - 5, px, H - p + 5, "rgba(255,255,255,.25)", 1);
    text(ctx, `1e${x}`, px, H - p + 24, "rgba(234,240,255,.68)", 12, "center");
  }

  /*
    y axis: log10(error)
  */
  const yStart = Math.ceil(yMinLog);
  const yEnd = Math.floor(yMaxLog);

  for (let e = yStart; e <= yEnd; e++) {
    const py = Ylog(10 ** e);

    line(ctx, p - 5, py, p + 5, py, "rgba(255,255,255,.25)", 1);
    text(ctx, `1e${e}`, p - 12, py + 4, "rgba(234,240,255,.68)", 12, "right");

    line(ctx, p, py, W - p, py, "rgba(255,255,255,.06)", 1);
  }

  text(ctx, "h", W - p + 18, H - p + 4, "rgba(234,240,255,.75)", 13);
  text(ctx, "error", p - 4, p - 18, "rgba(234,240,255,.75)", 13, "center");
}

function drawErrorCurve(ctx, xs, vals, X, Ylog, key, color, width = 3) {
  ctx.save();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();

  vals.forEach((v, i) => {
    const px = X(xs[i]);
    const py = Ylog(v[key]);

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });

  ctx.stroke();

  ctx.restore();
}

function drawErrorRegions(ctx, W, H, p) {
  /*
    左侧：h 小，round-off 主导。
    右侧：h 大，truncation 主导。
  */
  text(ctx, "h 太小", p + 42, p + 28, "#4cc6ff", 15);
  text(ctx, "round-off 被放大", p + 42, p + 50, "rgba(76,198,255,.8)", 13);

  text(ctx, "h 太大", W - p - 120, p + 28, "#ff6e86", 15);
  text(ctx, "truncation 太粗糙", W - p - 150, p + 50, "rgba(255,110,134,.8)", 13);

  /*
    小机器人和小怪兽保留，但降低主导感，避免影响曲线理解。
  */
  text(ctx, "🤖", p + 28, H - p - 12, "#fff", 32);
  text(ctx, "👹", W - p - 58, H - p - 12, "#fff", 32);
}

function drawBestH(ctx, X, Ylog, p, H) {
  const best = errBest();
  const bestLog = Math.log10(best);
  const bestData = errData(bestLog);

  line(ctx, X(bestLog), p, X(bestLog), H - p, "#ffd45a", 2, [8, 6]);

  circle(ctx, X(bestLog), Ylog(bestData.total), 9, "#ffd45a", {
    shadow: 12,
    stroke: "#ffffff",
    strokeWidth: 1.5
  });

  text(ctx, "最佳 h", X(bestLog), p + 22, "#ffd45a", 14, "center");
  text(ctx, `h*=${fmt(best, 4)}`, X(bestLog), p + 44, "rgba(255,212,90,.82)", 13, "center");
}

function drawCurrentH(ctx, X, Ylog, d) {
  const currentLog = Math.log10(d.h);

  /*
    当前 h 的 total error 点。
  */
  line(
    ctx,
    X(currentLog),
    Ylog(Math.min(d.round, d.trunc, d.total)),
    X(currentLog),
    Ylog(Math.max(d.round, d.trunc, d.total)),
    "rgba(255,255,255,.28)",
    1.5,
    [5, 5]
  );

  circle(ctx, X(currentLog), Ylog(d.round), 7, "#4cc6ff");
  circle(ctx, X(currentLog), Ylog(d.trunc), 7, "#ff6e86");
  circle(ctx, X(currentLog), Ylog(d.total), 10, "#ffffff", {
    shadow: 14,
    stroke: "#5ee38a",
    strokeWidth: 2
  });

  text(ctx, "当前 h", X(currentLog), Ylog(d.total) - 18, "#ffffff", 13, "center");
}

function drawErrorLegend(ctx, W, p) {
  const x = W - p - 210;
  const y = p + 88;

  line(ctx, x, y, x + 34, y, "#4cc6ff", 4);
  text(ctx, "round-off error", x + 44, y + 4, "rgba(234,240,255,.82)", 13);

  line(ctx, x, y + 24, x + 34, y + 24, "#ff6e86", 4);
  text(ctx, "truncation error", x + 44, y + 28, "rgba(234,240,255,.82)", 13);

  line(ctx, x, y + 48, x + 34, y + 48, "#5ee38a", 4);
  text(ctx, "total error", x + 44, y + 52, "rgba(234,240,255,.82)", 13);
}

function drawErrorFormula(ctx, p) {
  text(ctx, "Total error ≈ C h² + ε·ops / h", p, 42, "#ffd45a", 16);
  text(ctx, "左边受 round-off 控制，右边受 truncation 控制，中间形成最佳 h valley。", p, 66, "rgba(234,240,255,.72)", 13);
}

function updateErrorStats(d) {
  const best = errBest();

  const ratio =
    d.trunc > 0
      ? d.round / d.trunc
      : Infinity;

  let dominant = "balanced";

  if (d.round > d.trunc * 1.4) dominant = "round-off";
  if (d.trunc > d.round * 1.4) dominant = "truncation";

  $("#errStats").innerHTML = `
    <div class="stat">
      <small>round-off</small>
      <b>${fmt(d.round, 7)}</b>
    </div>

    <div class="stat">
      <small>truncation</small>
      <b>${fmt(d.trunc, 7)}</b>
    </div>

    <div class="stat">
      <small>total</small>
      <b>${fmt(d.total, 7)}</b>
    </div>

    <div class="stat">
      <small>best h</small>
      <b>${fmt(best, 5)}</b>
    </div>

    <div class="stat">
      <small>round / trunc</small>
      <b>${fmt(ratio, 4)}</b>
    </div>

    <div class="stat">
      <small>dominant</small>
      <b>${dominant}</b>
    </div>
  `;

  $("#errSee").textContent = errSeeMessage(d);
}

function resetErrors() {
  $("#errH").value = -1;
  $("#errEps").value = -5;
  $("#errCurv").value = 1;
  $("#errOps").value = 40;

  updateErrors();
}

$("#errBest").addEventListener("click", () => {
  const bestLog = Math.log10(errBest());

  $("#errH").value = clamp(bestLog, -4, 0);

  updateErrors();

  toast("已移动到最佳 h valley。");
});

$("#errReset").addEventListener("click", resetErrors);

["errH", "errEps", "errCurv", "errOps"].forEach(id => {
  $("#" + id).addEventListener("input", updateErrors);
});

resetErrors();