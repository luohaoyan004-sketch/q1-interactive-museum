/* =========================================================
   Integration Lab
   Trapezoidal Rule / Simpson 3/8 Rule Visualizer
   ========================================================= */

function fArea(t, x) {
  if (t === "sin") {
    return Math.sin(x) + 2;
  }

  if (t === "quad") {
    return 0.18 * x * x + 1;
  }

  return Math.log(x + 1) + 1;
}

function exactArea(t, a, b) {
  if (t === "sin") {
    return (-Math.cos(b) + 2 * b) - (-Math.cos(a) + 2 * a);
  }

  if (t === "quad") {
    return (0.18 * b * b * b / 3 + b) - (0.18 * a * a * a / 3 + a);
  }

  /*
    ∫ [ln(x+1)+1] dx
    = (x+1)ln(x+1) - (x+1) + x
  */
  return (
    ((b + 1) * Math.log(b + 1) - (b + 1) + b) -
    ((a + 1) * Math.log(a + 1) - (a + 1) + a)
  );
}

function areaFunctionName(t) {
  if (t === "sin") return "sin(x) + 2";
  if (t === "quad") return "0.18x² + 1";
  return "ln(x + 1) + 1";
}

function areaMethodName(m) {
  if (m === "trap") return "Trapezoidal Rule";
  if (m === "simp") return "Simpson 3/8 Rule";
  return m;
}

function updateIntegration() {
  const t = $("#areaFunc").value;
  const m = $("#areaMethod").value;

  let n = Math.max(1, Math.round(+$("#areaN").value));

  /*
    Simpson 3/8 Rule 要求 n 必须是 3 的倍数。
    因为每一组需要 3 个小区间、4 个点。
  */
  if (m === "simp" && n % 3 !== 0) {
    n += 3 - n % 3;
  }

  $("#areaN").value = n;
  $("#areaNL").textContent = n;

  const a = 0;
  const b = 6;
  const h = (b - a) / n;

  let approx = 0;

  if (m === "trap") {
    approx = trapezoidalApprox(t, a, b, n, h);
  } else {
    approx = simpson38Approx(t, a, b, n, h);
  }

  const exact = exactArea(t, a, b);
  const error = approx - exact;

  const ctx = ctx2("areaCanvas");
  clear(ctx);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = 64;

  const yMax = getAreaYMax(t, a, b);

  const X = x => p + (x - a) / (b - a) * (W - 2 * p);
  const Y = y => H - p - y / yMax * (H - 2 * p);
  const baseY = H - p;

  grid(ctx, 55);

  drawAreaAxes(ctx, W, H, p, X, Y, a, b, yMax);
  drawTrueAreaBackground(ctx, t, a, b, X, Y, baseY);

  if (m === "trap") {
    drawTrapezoids(ctx, t, a, n, h, X, Y, baseY);
  } else {
    drawSimpson38Groups(ctx, t, a, n, h, X, Y, baseY);
  }

  drawAreaCurve(ctx, t, a, b, X, Y);
  drawAreaNodes(ctx, t, a, n, h, X, Y);
  drawIntegrationTitle(ctx, t, m, n, h);

  updateIntegrationStats({
    method: m,
    func: t,
    n,
    h,
    approx,
    exact,
    error
  });
}

function trapezoidalApprox(t, a, b, n, h) {
  let approx = 0.5 * (fArea(t, a) + fArea(t, b));

  for (let i = 1; i < n; i++) {
    approx += fArea(t, a + i * h);
  }

  return approx * h;
}

function simpson38Approx(t, a, b, n, h) {
  let approx = 0;

  for (let i = 0; i < n; i += 3) {
    const x0 = a + i * h;
    const x1 = x0 + h;
    const x2 = x0 + 2 * h;
    const x3 = x0 + 3 * h;

    approx += 3 * h / 8 * (
      fArea(t, x0) +
      3 * fArea(t, x1) +
      3 * fArea(t, x2) +
      fArea(t, x3)
    );
  }

  return approx;
}

function getAreaYMax(t, a, b) {
  let maxY = 0;

  for (let x = a; x <= b; x += 0.02) {
    maxY = Math.max(maxY, fArea(t, x));
  }

  return maxY * 1.28;
}

function drawAreaAxes(ctx, W, H, p, X, Y, a, b, yMax) {
  line(ctx, p, H - p, W - p, H - p, "rgba(255,255,255,.18)", 1.5);
  line(ctx, p, p, p, H - p, "rgba(255,255,255,.18)", 1.5);

  for (let x = a; x <= b; x += 1) {
    line(ctx, X(x), H - p - 5, X(x), H - p + 5, "rgba(255,255,255,.22)", 1);
    text(ctx, fmt(x, 0), X(x), H - p + 22, "rgba(234,240,255,.65)", 12, "center");
  }

  const yStep = yMax / 4;

  for (let i = 0; i <= 4; i++) {
    const y = i * yStep;
    line(ctx, p - 5, Y(y), p + 5, Y(y), "rgba(255,255,255,.22)", 1);
    text(ctx, fmt(y, 1), p - 12, Y(y) + 4, "rgba(234,240,255,.65)", 12, "right");
  }

  text(ctx, "x", W - p + 18, H - p + 4, "rgba(234,240,255,.75)", 13);
  text(ctx, "f(x)", p - 6, p - 16, "rgba(234,240,255,.75)", 13, "center");
}

function drawTrueAreaBackground(ctx, t, a, b, X, Y, baseY) {
  /*
    淡白色背景表示真实积分区域。
    后面绿色 / 蓝色区域表示数值近似。
  */
  ctx.save();

  ctx.fillStyle = "rgba(255,255,255,.055)";
  ctx.beginPath();
  ctx.moveTo(X(a), baseY);

  for (let x = a; x <= b + 0.001; x += 0.025) {
    ctx.lineTo(X(x), Y(fArea(t, x)));
  }

  ctx.lineTo(X(b), baseY);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawTrapezoids(ctx, t, a, n, h, X, Y, baseY) {
  for (let i = 0; i < n; i++) {
    const x0 = a + i * h;
    const x1 = x0 + h;

    const y0 = fArea(t, x0);
    const y1 = fArea(t, x1);

    ctx.save();

    ctx.fillStyle = "rgba(94,227,138,.18)";
    ctx.strokeStyle = "rgba(94,227,138,.55)";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(X(x0), baseY);
    ctx.lineTo(X(x0), Y(y0));
    ctx.lineTo(X(x1), Y(y1));
    ctx.lineTo(X(x1), baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    /*
      梯形顶部割线，强调 trapezoidal rule 用直线近似曲线。
    */
    line(ctx, X(x0), Y(y0), X(x1), Y(y1), "#5ee38a", 2);
  }

  text(ctx, "Trapezoidal：用一段段直线顶部的梯形近似曲线下面积", 70, 42, "#ffd45a", 16);
}

function drawSimpson38Groups(ctx, t, a, n, h, X, Y, baseY) {
  for (let i = 0; i < n; i += 3) {
    const x0 = a + i * h;
    const x1 = x0 + h;
    const x2 = x0 + 2 * h;
    const x3 = x0 + 3 * h;

    /*
      每 3 个小区间形成一组 Simpson 3/8。
    */
    ctx.save();

    ctx.fillStyle = "rgba(76,198,255,.16)";
    ctx.strokeStyle = "rgba(76,198,255,.5)";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(X(x0), baseY);

    for (let x = x0; x <= x3 + 0.001; x += 0.025) {
      ctx.lineTo(X(x), Y(fArea(t, x)));
    }

    ctx.lineTo(X(x3), baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    /*
      组边界线。
    */
    line(ctx, X(x0), baseY, X(x0), Y(fArea(t, x0)), "rgba(76,198,255,.36)", 1.5, [5, 5]);
    line(ctx, X(x3), baseY, X(x3), Y(fArea(t, x3)), "rgba(76,198,255,.36)", 1.5, [5, 5]);

    /*
      组内四个权重点。
    */
    drawWeightLabel(ctx, X(x0), Y(fArea(t, x0)), "1");
    drawWeightLabel(ctx, X(x1), Y(fArea(t, x1)), "3");
    drawWeightLabel(ctx, X(x2), Y(fArea(t, x2)), "3");
    drawWeightLabel(ctx, X(x3), Y(fArea(t, x3)), "1");

    text(
      ctx,
      "1 : 3 : 3 : 1",
      X((x0 + x3) / 2),
      Y(fArea(t, (x0 + x3) / 2)) - 18,
      "#ffd45a",
      12,
      "center"
    );
  }

  text(ctx, "Simpson 3/8：每 3 个小区间一组，权重是 1:3:3:1", 70, 42, "#ffd45a", 16);
}

function drawWeightLabel(ctx, x, y, label) {
  circle(ctx, x, y, 8, "#ffd45a", {
    shadow: 8,
    stroke: "#061020",
    strokeWidth: 1
  });

  text(ctx, label, x, y + 4, "#061020", 11, "center", {
    weight: 700
  });
}

function drawAreaCurve(ctx, t, a, b, X, Y) {
  ctx.save();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();

  for (let x = a; x <= b + 0.001; x += 0.02) {
    const px = X(x);
    const py = Y(fArea(t, x));

    if (x <= a + 0.001) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }

  ctx.stroke();

  ctx.restore();
}

function drawAreaNodes(ctx, t, a, n, h, X, Y) {
  for (let i = 0; i <= n; i++) {
    const x = a + i * h;
    const y = fArea(t, x);

    const color = i === 0 || i === n
      ? "#ffd45a"
      : "#eaf0ff";

    circle(ctx, X(x), Y(y), 4.5, color);
  }
}

function drawIntegrationTitle(ctx, t, m, n, h) {
  const formula =
    m === "trap"
      ? "I ≈ h/2 [f₀ + 2Σfᵢ + fₙ]"
      : "I ≈ 3h/8 [f₀ + 3f₁ + 3f₂ + f₃] per group";

  text(ctx, `Function: ${areaFunctionName(t)}`, 70, 68, "rgba(234,240,255,.72)", 14);
  text(ctx, formula, 70, 92, "rgba(234,240,255,.68)", 14);
  text(ctx, `n = ${n}, h = ${fmt(h, 4)}`, 70, 116, "rgba(234,240,255,.55)", 13);
}

function updateIntegrationStats(data) {
  const {
    method,
    func,
    n,
    h,
    approx,
    exact,
    error
  } = data;

  const absError = Math.abs(error);
  const relError = exact !== 0 ? absError / Math.abs(exact) : 0;

  let see;

  if (method === "trap") {
    see = "梯形法用直线代替曲线。n 越大，梯形越窄，通常误差越小。";
  } else {
    see = "Simpson 3/8 每 3 个小区间一组，用 1:3:3:1 权重提高精度。";
  }

  const seeBox = $("#areaSee");
  if (seeBox) {
    seeBox.textContent = see;
  }

  $("#areaStats").innerHTML = `
    <div class="stat">
      <small>method</small>
      <b>${areaMethodName(method)}</b>
    </div>

    <div class="stat">
      <small>function</small>
      <b>${areaFunctionName(func)}</b>
    </div>

    <div class="stat">
      <small>n</small>
      <b>${n}</b>
    </div>

    <div class="stat">
      <small>h</small>
      <b>${fmt(h, 4)}</b>
    </div>

    <div class="stat">
      <small>approx</small>
      <b>${fmt(approx, 6)}</b>
    </div>

    <div class="stat">
      <small>exact</small>
      <b>${fmt(exact, 6)}</b>
    </div>

    <div class="stat">
      <small>error</small>
      <b>${fmt(error, 6)}</b>
    </div>

    <div class="stat">
      <small>relative error</small>
      <b>${fmt(relError * 100, 4)}%</b>
    </div>
  `;
}

["areaFunc", "areaMethod", "areaN"].forEach(id => {
  $("#" + id).addEventListener("input", updateIntegration);
});

updateIntegration();