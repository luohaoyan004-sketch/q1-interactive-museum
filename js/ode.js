/* =========================================================
   ODE Lab
   y' = -a y, y(0)=1
   Explicit Euler / Implicit Euler / 2nd-order Taylor
   ========================================================= */

function odeExact(x, a) {
  return Math.exp(-a * x);
}

function odeMethodName(m) {
  if (m === "explicit") return "Explicit Euler";
  if (m === "implicit") return "Implicit Euler";
  if (m === "second") return "Second-order Taylor";
  return m;
}

function odeStep(y, h, a, method) {
  if (method === "explicit") {
    /*
      y_{n+1} = y_n + h(-a y_n)
              = (1 - ah)y_n
    */
    return y * (1 - a * h);
  }

  if (method === "implicit") {
    /*
      y_{n+1} = y_n + h(-a y_{n+1})
      y_{n+1}(1+ah) = y_n
      y_{n+1} = y_n / (1+ah)
    */
    return y / (1 + a * h);
  }

  /*
    2nd-order Taylor:
    y'  = -ay
    y'' = a²y
    y_{n+1} = y_n + h y'_n + h²/2 y''_n
            = y_n(1 - ah + (ah)²/2)
  */
  return y * (1 - a * h + (a * a * h * h) / 2);
}

function odeFormula(method) {
  if (method === "explicit") {
    return "Explicit Euler:  yₙ₊₁ = (1 - ah)yₙ";
  }

  if (method === "implicit") {
    return "Implicit Euler:  yₙ₊₁ = yₙ / (1 + ah)";
  }

  return "Second-order Taylor:  yₙ₊₁ = [1 - ah + (ah)²/2]yₙ";
}

function odeStabilityText(method, ah) {
  if (method !== "explicit") {
    return "stable for this decay test";
  }

  /*
    For explicit Euler on y'=-ay:
    amplification factor g = 1 - ah.
    stable if |1-ah| < 1 → 0 < ah < 2.
    monotone decay if 0 < ah < 1.
  */
  if (ah < 1) return "stable monotone";
  if (ah < 2) return "stable but oscillatory";
  return "unstable";
}

function odeSeeText(method, ah) {
  if (method === "explicit") {
    if (ah < 1) {
      return "显式 Euler 使用当前点的斜率向前走。a·h 小于 1 时，衰减通常比较平稳。";
    }

    if (ah < 2) {
      return "显式 Euler 的放大因子 1-a·h 为负，会出现符号交替，所以数值解可能上下震荡。";
    }

    return "显式 Euler 对 y'=-ay 的稳定条件是 0<a·h<2。现在 a·h 太大，容易发散。";
  }

  if (method === "implicit") {
    return "隐式 Euler 使用下一步的斜率，公式为 yₙ₊₁=yₙ/(1+a·h)，对衰减问题更稳定。";
  }

  return "二阶 Taylor 多保留了 h² 项，通常比普通 Euler 更准确，但步长太大时仍会有误差。";
}

function computeODEPoints(method, h, a) {
  const pts = [];
  let x = 0;
  let y = 1;

  /*
    使用 while + step index，避免浮点累加导致最后一步错过。
  */
  const steps = Math.ceil(3 / h);

  for (let i = 0; i <= steps; i++) {
    x = Math.min(i * h, 3);
    pts.push([x, y]);

    if (i < steps) {
      const actualH = Math.min(h, 3 - x);
      y = odeStep(y, actualH, a, method);
    }
  }

  return pts;
}

function updateODE() {
  const method = $("#odeMethod").value;

  let h = Math.max(0.01, +$("#odeH").value);
  let a = Math.max(0.01, +$("#odeA").value);

  $("#odeH").value = h;
  $("#odeA").value = a;

  $("#odeHL").textContent = fmt(h, 2);
  $("#odeAL").textContent = fmt(a, 2);

  const pts = computeODEPoints(method, h, a);

  const exactPts = [];
  for (let x = 0; x <= 3.0001; x += 0.01) {
    exactPts.push([x, odeExact(x, a)]);
  }

  const allY = [
    ...pts.map(p => p[1]),
    ...exactPts.map(p => p[1])
  ];

  const yMinRaw = Math.min(...allY, 0);
  const yMaxRaw = Math.max(...allY, 1);

  const padY = Math.max(0.08, (yMaxRaw - yMinRaw) * 0.16);
  const yMin = yMinRaw - padY;
  const yMax = yMaxRaw + padY;

  const ctx = ctx2("odeCanvas");
  clear(ctx);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const p = 65;

  const X = x => p + x / 3 * (W - 2 * p);
  const Y = y => H - p - (y - yMin) / (yMax - yMin) * (H - 2 * p);

  grid(ctx, 60);

  drawODEAxes(ctx, W, H, p, X, Y, yMin, yMax);
  drawODETitle(ctx, method, h, a);
  drawODEExact(ctx, X, Y, a);
  drawODENumerical(ctx, X, Y, pts, method);
  drawODESlopeSample(ctx, X, Y, pts, a);
  drawODEFinalError(ctx, X, Y, pts, a);

  updateODEStats(method, h, a, pts);
}

function drawODEAxes(ctx, W, H, p, X, Y, yMin, yMax) {
  line(ctx, p, H - p, W - p, H - p, "rgba(255,255,255,.18)", 1.5);
  line(ctx, p, p, p, H - p, "rgba(255,255,255,.18)", 1.5);

  for (let x = 0; x <= 3; x += 0.5) {
    line(ctx, X(x), H - p - 5, X(x), H - p + 5, "rgba(255,255,255,.22)", 1);
    text(ctx, fmt(x, 1), X(x), H - p + 22, "rgba(234,240,255,.65)", 12, "center");
  }

  const ticks = 4;

  for (let i = 0; i <= ticks; i++) {
    const y = yMin + (yMax - yMin) * i / ticks;

    line(ctx, p - 5, Y(y), p + 5, Y(y), "rgba(255,255,255,.22)", 1);
    text(ctx, fmt(y, 2), p - 12, Y(y) + 4, "rgba(234,240,255,.65)", 12, "right");
  }

  text(ctx, "x", W - p + 18, H - p + 4, "rgba(234,240,255,.75)", 13);
  text(ctx, "y", p - 6, p - 16, "rgba(234,240,255,.75)", 13, "center");
}

function drawODETitle(ctx, method, h, a) {
  text(ctx, "ODE：y′ = -a y,  y(0)=1", 70, 42, "#ffd45a", 17);
  text(ctx, odeFormula(method), 70, 68, "rgba(234,240,255,.72)", 14);
  text(ctx, `a = ${fmt(a, 2)}, h = ${fmt(h, 2)}, a·h = ${fmt(a * h, 3)}`, 70, 92, "rgba(234,240,255,.55)", 13);
}

function drawODEExact(ctx, X, Y, a) {
  ctx.save();

  ctx.strokeStyle = "#4cc6ff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();

  for (let x = 0; x <= 3.0001; x += 0.01) {
    const yy = odeExact(x, a);

    if (x === 0) {
      ctx.moveTo(X(x), Y(yy));
    } else {
      ctx.lineTo(X(x), Y(yy));
    }
  }

  ctx.stroke();
  ctx.restore();

  text(ctx, "蓝色：exact solution  y=e⁻ᵃˣ", 70, 118, "#4cc6ff", 13);
}

function drawODENumerical(ctx, X, Y, pts, method) {
  const color =
    method === "explicit"
      ? "#5ee38a"
      : method === "implicit"
        ? "#a98bff"
        : "#ffd45a";

  ctx.save();

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();

  pts.forEach((q, i) => {
    if (i === 0) ctx.moveTo(X(q[0]), Y(q[1]));
    else ctx.lineTo(X(q[0]), Y(q[1]));
  });

  ctx.stroke();
  ctx.restore();

  pts.forEach(q => {
    circle(ctx, X(q[0]), Y(q[1]), 5.5, color, {
      shadow: 6,
      stroke: "#061020",
      strokeWidth: 1
    });
  });

  text(ctx, "数值解：每一步用公式从 yₙ 推到 yₙ₊₁", 70, 140, color, 13);
}

function drawODESlopeSample(ctx, X, Y, pts, a) {
  if (pts.length < 2) return;

  const sample = pts[Math.min(2, pts.length - 1)];
  const x = sample[0];
  const y = sample[1];

  const slope = -a * y;
  const len = 0.28;

  line(
    ctx,
    X(x - len),
    Y(y - slope * len),
    X(x + len),
    Y(y + slope * len),
    "#ffd45a",
    2.5
  );

  text(ctx, "local slope = -ay", X(x), Y(y) - 24, "#ffd45a", 12, "center");
}

function drawODEFinalError(ctx, X, Y, pts, a) {
  const last = pts[pts.length - 1];
  const exact = odeExact(last[0], a);

  line(
    ctx,
    X(last[0]),
    Y(last[1]),
    X(last[0]),
    Y(exact),
    "#ff6e86",
    3,
    [6, 5]
  );

  circle(ctx, X(last[0]), Y(exact), 6, "#4cc6ff");
  circle(ctx, X(last[0]), Y(last[1]), 7, "#ff6e86");

  text(
    ctx,
    "final error",
    X(last[0]) - 34,
    (Y(last[1]) + Y(exact)) / 2,
    "#ff6e86",
    12,
    "right"
  );
}

function updateODEStats(method, h, a, pts) {
  const last = pts[pts.length - 1];
  const exact = odeExact(last[0], a);
  const error = last[1] - exact;
  const absError = Math.abs(error);
  const ah = a * h;

  const stability = odeStabilityText(method, ah);

  const see = $("#odeSee");
  if (see) {
    see.textContent = odeSeeText(method, ah);
  }

  $("#odeStats").innerHTML = `
    <div class="stat">
      <small>method</small>
      <b>${odeMethodName(method)}</b>
    </div>

    <div class="stat">
      <small>step count</small>
      <b>${pts.length - 1}</b>
    </div>

    <div class="stat">
      <small>a·h</small>
      <b>${fmt(ah, 4)}</b>
    </div>

    <div class="stat">
      <small>stability</small>
      <b>${stability}</b>
    </div>

    <div class="stat">
      <small>numerical final</small>
      <b>${fmt(last[1], 6)}</b>
    </div>

    <div class="stat">
      <small>exact final</small>
      <b>${fmt(exact, 6)}</b>
    </div>

    <div class="stat">
      <small>signed error</small>
      <b>${fmt(error, 6)}</b>
    </div>

    <div class="stat">
      <small>absolute error</small>
      <b>${fmt(absError, 6)}</b>
    </div>
  `;
}

["odeMethod", "odeH", "odeA"].forEach(id => {
  $("#" + id).addEventListener("input", updateODE);
});

updateODE();