/* =========================================================
   Differentiation Lab
   Numerical derivatives:
   forward / backward / centered / second derivative
   ========================================================= */

function dfun(x) {
  return Math.sin(x) + 0.12 * x * x + 1.4;
}

function dtrue(x) {
  return Math.cos(x) + 0.24 * x;
}

function d2true(x) {
  return -Math.sin(x) + 0.24;
}

function diffMethodName(m) {
  if (m === "forward") return "Forward difference";
  if (m === "backward") return "Backward difference";
  if (m === "centered") return "Centered difference";
  if (m === "second") return "Second derivative";
  return m;
}

function updateDiff() {
  const m = $("#diffMethod").value;

  let x = +$("#diffX").value;
  let h = +$("#diffH").value;

  /*
    避免 h = 0 或极小值导致除零 / 数值爆炸。
  */
  h = Math.max(0.01, Math.abs(h));

  $("#diffX").value = x;
  $("#diffH").value = h;

  $("#diffXL").textContent = fmt(x, 2);
  $("#diffHL").textContent = fmt(h, 2);

  const ctx = ctx2("diffCanvas");
  clear(ctx);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = 65;

  const a = 0;
  const b = 6;

  const yMin = 0;
  const yMax = 5.2;

  const X = t => p + (t - a) / (b - a) * (W - 2 * p);
  const Y = y => H - p - (y - yMin) / (yMax - yMin) * (H - 2 * p);

  grid(ctx, 55);

  drawDiffAxes(ctx, W, H, p, X, Y, a, b, yMin, yMax);
  drawDiffCurve(ctx, X, Y, a, b);

  let approx;
  let exact;

  if (m === "second") {
    approx =
      (dfun(x + h) - 2 * dfun(x) + dfun(x - h)) / (h * h);

    exact = d2true(x);

    drawSecondDerivativeView(ctx, X, Y, x, h, approx, exact);
  } else {
    if (m === "forward") {
      approx = (dfun(x + h) - dfun(x)) / h;
      drawFirstDerivativeView(ctx, X, Y, x, h, approx, "forward");
    }

    else if (m === "backward") {
      approx = (dfun(x) - dfun(x - h)) / h;
      drawFirstDerivativeView(ctx, X, Y, x, h, approx, "backward");
    }

    else {
      approx = (dfun(x + h) - dfun(x - h)) / (2 * h);
      drawFirstDerivativeView(ctx, X, Y, x, h, approx, "centered");
    }

    exact = dtrue(x);

    drawExactTangent(ctx, X, Y, x, exact);
  }

  drawDiffTitle(ctx, m, x, h);

  $("#diffStats").innerHTML = `
    <div class="stat">
      <small>method</small>
      <b>${diffMethodName(m)}</b>
    </div>

    <div class="stat">
      <small>h</small>
      <b>${fmt(h, 3)}</b>
    </div>

    <div class="stat">
      <small>approx</small>
      <b>${fmt(approx, 5)}</b>
    </div>

    <div class="stat">
      <small>exact</small>
      <b>${fmt(exact, 5)}</b>
    </div>

    <div class="stat">
      <small>error</small>
      <b>${fmt(approx - exact, 5)}</b>
    </div>
  `;
}

function drawDiffAxes(ctx, W, H, p, X, Y, a, b, yMin, yMax) {
  line(ctx, p, H - p, W - p, H - p, "rgba(255,255,255,.18)", 1.5);
  line(ctx, p, p, p, H - p, "rgba(255,255,255,.18)", 1.5);

  for (let t = a; t <= b; t += 1) {
    line(ctx, X(t), H - p - 5, X(t), H - p + 5, "rgba(255,255,255,.22)", 1);
    text(ctx, fmt(t, 0), X(t), H - p + 22, "rgba(234,240,255,.65)", 12, "center");
  }

  for (let y = yMin; y <= yMax; y += 1) {
    line(ctx, p - 5, Y(y), p + 5, Y(y), "rgba(255,255,255,.22)", 1);
    text(ctx, fmt(y, 0), p - 14, Y(y) + 4, "rgba(234,240,255,.65)", 12, "right");
  }

  text(ctx, "x", W - p + 18, H - p + 4, "rgba(234,240,255,.75)", 13);
  text(ctx, "f(x)", p - 5, p - 16, "rgba(234,240,255,.75)", 13, "center");
}

function drawDiffCurve(ctx, X, Y, a, b) {
  ctx.save();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();

  for (let t = a; t <= b + 0.001; t += 0.02) {
    const px = X(t);
    const py = Y(dfun(t));

    if (t <= a + 0.001) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }

  ctx.stroke();

  ctx.restore();
}

function drawFirstDerivativeView(ctx, X, Y, x, h, approx, method) {
  const y = dfun(x);

  let xA;
  let xB;

  if (method === "forward") {
    xA = x;
    xB = x + h;
  } else if (method === "backward") {
    xA = x - h;
    xB = x;
  } else {
    xA = x - h;
    xB = x + h;
  }

  const yA = dfun(xA);
  const yB = dfun(xB);

  /*
    黄色割线：数值近似斜率。
  */
  line(ctx, X(xA), Y(yA), X(xB), Y(yB), "#ffd45a", 4);

  /*
    把割线延长一点，让 slope 更容易看。
  */
  const extend = 0.65;
  const midX = (xA + xB) / 2;
  const midY = (yA + yB) / 2;

  line(
    ctx,
    X(midX - extend),
    Y(midY - approx * extend),
    X(midX + extend),
    Y(midY + approx * extend),
    "rgba(255,212,90,.42)",
    2,
    [7, 7]
  );

  /*
    当前点 x。
  */
  circle(ctx, X(x), Y(y), 9, "#5ee38a", {
    shadow: 10,
    stroke: "#ffffff",
    strokeWidth: 1.5
  });

  /*
    用到的采样点。
  */
  circle(ctx, X(xA), Y(yA), 8, "#ffd45a");
  circle(ctx, X(xB), Y(yB), 8, "#ffd45a");

  /*
    辅助虚线：显示 Δx 和 Δy。
  */
  line(ctx, X(xA), Y(yA), X(xB), Y(yA), "rgba(255,212,90,.35)", 1.5, [5, 5]);
  line(ctx, X(xB), Y(yA), X(xB), Y(yB), "rgba(255,212,90,.35)", 1.5, [5, 5]);

  const label =
    method === "forward"
      ? "Forward: 用 x 和 x+h 两点的割线近似切线"
      : method === "backward"
        ? "Backward: 用 x-h 和 x 两点的割线近似切线"
        : "Centered: 用 x-h 和 x+h 两点的割线近似切线，通常更准确";

  text(ctx, label, 70, 42, "#ffd45a", 16);

  text(
    ctx,
    `approx slope = ${fmt(approx, 4)}`,
    X(x),
    Y(y) - 28,
    "#ffd45a",
    14,
    "center"
  );

  text(ctx, "x", X(x), Y(y) + 28, "#5ee38a", 14, "center");
  text(ctx, "sample", X(xA), Y(yA) - 18, "#ffd45a", 12, "center");
  text(ctx, "sample", X(xB), Y(yB) - 18, "#ffd45a", 12, "center");
}

function drawExactTangent(ctx, X, Y, x, exactSlope) {
  const y = dfun(x);
  const len = 0.9;

  /*
    蓝色切线：真实导数。
  */
  line(
    ctx,
    X(x - len),
    Y(y - exactSlope * len),
    X(x + len),
    Y(y + exactSlope * len),
    "#4cc6ff",
    2.5,
    [8, 6]
  );

  text(
    ctx,
    "蓝色虚线 = exact derivative",
    X(x + 1.0),
    Y(y + exactSlope * 1.0) - 10,
    "#4cc6ff",
    13
  );
}

function drawSecondDerivativeView(ctx, X, Y, x, h, approx, exact) {
  const xm = x - h;
  const xc = x;
  const xp = x + h;

  const ym = dfun(xm);
  const yc = dfun(xc);
  const yp = dfun(xp);

  /*
    三点：左、中、右。
  */
  circle(ctx, X(xm), Y(ym), 8, "#ffd45a");
  circle(ctx, X(xc), Y(yc), 10, "#5ee38a", {
    shadow: 10,
    stroke: "#ffffff",
    strokeWidth: 1.5
  });
  circle(ctx, X(xp), Y(yp), 8, "#ffd45a");

  /*
    连接三点，强调它在看弯曲程度，不是单纯斜率。
  */
  line(ctx, X(xm), Y(ym), X(xc), Y(yc), "rgba(255,212,90,.65)", 3);
  line(ctx, X(xc), Y(yc), X(xp), Y(yp), "rgba(255,212,90,.65)", 3);

  /*
    显示中心点相对于左右平均高度的偏差。
    这能直观解释 f(x+h)-2f(x)+f(x-h)。
  */
  const avgY = (ym + yp) / 2;

  line(
    ctx,
    X(xm),
    Y(avgY),
    X(xp),
    Y(avgY),
    "rgba(169,139,255,.65)",
    2,
    [7, 7]
  );

  line(
    ctx,
    X(xc),
    Y(avgY),
    X(xc),
    Y(yc),
    "#a98bff",
    3,
    [5, 5]
  );

  text(ctx, "Second derivative: 看曲线的弯曲程度 curvature", 70, 42, "#ffd45a", 16);

  text(
    ctx,
    "f(x+h) - 2f(x) + f(x-h)",
    X(xc),
    Y(Math.max(yc, avgY)) - 34,
    "#a98bff",
    14,
    "center"
  );

  text(ctx, "x-h", X(xm), Y(ym) - 18, "#ffd45a", 13, "center");
  text(ctx, "x", X(xc), Y(yc) + 28, "#5ee38a", 13, "center");
  text(ctx, "x+h", X(xp), Y(yp) - 18, "#ffd45a", 13, "center");

  const curveMeaning =
    approx > 0
      ? "approx > 0：局部向上弯，像 U 形"
      : approx < 0
        ? "approx < 0：局部向下弯，像 ∩ 形"
        : "approx ≈ 0：局部接近直线";

  text(ctx, curveMeaning, 70, 66, "rgba(234,240,255,.75)", 14);

  text(
    ctx,
    `approx curvature = ${fmt(approx, 4)}，exact = ${fmt(exact, 4)}`,
    70,
    90,
    "rgba(234,240,255,.75)",
    14
  );
}

function drawDiffTitle(ctx, m, x, h) {
  const formulaMap = {
    forward: "f′(x) ≈ [f(x+h) - f(x)] / h",
    backward: "f′(x) ≈ [f(x) - f(x-h)] / h",
    centered: "f′(x) ≈ [f(x+h) - f(x-h)] / 2h",
    second: "f″(x) ≈ [f(x+h) - 2f(x) + f(x-h)] / h²"
  };

  text(
    ctx,
    formulaMap[m],
    70,
    118,
    "rgba(234,240,255,.68)",
    14
  );

  text(
    ctx,
    `x = ${fmt(x, 2)}, h = ${fmt(h, 2)}`,
    70,
    140,
    "rgba(234,240,255,.55)",
    13
  );
}

["diffMethod", "diffX", "diffH"].forEach(id => {
  $("#" + id).addEventListener("input", updateDiff);
});

updateDiff();