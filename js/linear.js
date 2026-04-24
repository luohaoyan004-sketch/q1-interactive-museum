/* =========================================================
   Linear Systems Lab
   LU Decomposition / Jacobi / Gauss-Seidel Visualizer
   ========================================================= */

/*
  Example system:

  4x + y = 7
  x + 3y = 5

  Exact solution:
  x = 16/11 ≈ 1.4545
  y = 13/11 ≈ 1.1818
*/

function linExactSolution() {
  return {
    x: 16 / 11,
    y: 13 / 11
  };
}

function linJacobiStep(old) {
  return {
    x: (7 - old.y) / 4,
    y: (5 - old.x) / 3
  };
}

function linGSStep(old) {
  const xNew = (7 - old.y) / 4;
  const yNew = (5 - xNew) / 3;

  return {
    x: xNew,
    y: yNew
  };
}

function linError(v) {
  const ex = linExactSolution();

  return Math.hypot(v.x - ex.x, v.y - ex.y);
}

function updateLinear() {
  const steps = +$("#linSteps").value;
  const view = $("#linView").value;

  $("#linStepsL").textContent = steps;

  const ctx = ctx2("linCanvas");
  clear(ctx);
  grid(ctx, 60);

  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  if (view === "lu") {
    drawLUView(ctx, W, H);
    return;
  }

  drawIterativeView(ctx, W, H, steps);
}

/* =========================================================
   LU VIEW
   ========================================================= */

function drawLUView(ctx, W, H) {
  text(ctx, "LU 分解：把 A 拆成 L × U", 70, 52, "#ffd45a", 22);
  text(
    ctx,
    "原本直接解 Ax=b，变成先解 Ly=b，再解 Ux=y。三角矩阵更容易回代。",
    70,
    80,
    "rgba(234,240,255,.72)",
    14
  );

  drawMatrixBlock(ctx, 105, 135, "A", "full");
  text(ctx, "=", 302, 230, "#ffffff", 30, "center");

  drawMatrixBlock(ctx, 360, 135, "L", "lower");
  text(ctx, "×", 555, 230, "#ffffff", 30, "center");

  drawMatrixBlock(ctx, 610, 135, "U", "upper");

  drawLUFlow(ctx, 110, 350);

  $("#linStats").innerHTML = `
    <div class="stat">
      <small>decomposition</small>
      <b>A = L U</b>
    </div>

    <div class="stat">
      <small>step 1</small>
      <b>Ly = b</b>
    </div>

    <div class="stat">
      <small>step 2</small>
      <b>Ux = y</b>
    </div>

    <div class="stat">
      <small>advantage</small>
      <b>triangular solve</b>
    </div>
  `;
}

function drawMatrixBlock(ctx, x, y, label, type) {
  const cell = 48;
  const gap = 6;

  text(ctx, label, x + 72, y - 20, "#ffffff", 20, "center");

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let fill = "rgba(255,255,255,.045)";
      let stroke = "rgba(255,255,255,.16)";
      let content = "";

      if (type === "full") {
        fill = "rgba(76,198,255,.18)";
        content = "a";
      }

      if (type === "lower") {
        if (r >= c) {
          fill = "rgba(94,227,138,.30)";
          content = r === c ? "1" : "l";
        } else {
          fill = "rgba(255,255,255,.035)";
          content = "0";
        }
      }

      if (type === "upper") {
        if (r <= c) {
          fill = "rgba(169,139,255,.30)";
          content = "u";
        } else {
          fill = "rgba(255,255,255,.035)";
          content = "0";
        }
      }

      const cx = x + c * (cell + gap);
      const cy = y + r * (cell + gap);

      ctx.save();

      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(cx, cy, cell, cell, 10);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      text(
        ctx,
        content,
        cx + cell / 2,
        cy + cell / 2 + 5,
        content === "0" ? "rgba(234,240,255,.38)" : "#ffffff",
        16,
        "center"
      );
    }
  }

  if (type === "lower") {
    text(ctx, "lower triangular", x + 72, y + 184, "rgba(94,227,138,.78)", 13, "center");
  }

  if (type === "upper") {
    text(ctx, "upper triangular", x + 72, y + 184, "rgba(169,139,255,.78)", 13, "center");
  }

  if (type === "full") {
    text(ctx, "full matrix", x + 72, y + 184, "rgba(76,198,255,.78)", 13, "center");
  }
}

function drawLUFlow(ctx, x, y) {
  roundRectFill(ctx, x, y, 680, 90, 22, "rgba(3,10,24,.52)");
  roundRectStroke(ctx, x, y, 680, 90, 22, "rgba(160,180,220,.18)", 1);

  text(ctx, "解方程流程", x + 24, y + 32, "#ffffff", 18);

  text(ctx, "Ax = b", x + 32, y + 67, "#4cc6ff", 17);
  drawArrow(ctx, x + 110, y + 62, x + 185, y + 62, "#ffd45a", 2.5, 9);

  text(ctx, "Ly = b", x + 215, y + 67, "#5ee38a", 17);
  drawArrow(ctx, x + 300, y + 62, x + 375, y + 62, "#ffd45a", 2.5, 9);

  text(ctx, "Ux = y", x + 405, y + 67, "#a98bff", 17);
  drawArrow(ctx, x + 495, y + 62, x + 570, y + 62, "#ffd45a", 2.5, 9);

  text(ctx, "x", x + 600, y + 67, "#ffffff", 18);
}

/* =========================================================
   JACOBI / GAUSS-SEIDEL VIEW
   ========================================================= */

function drawIterativeView(ctx, W, H, steps) {
  let jac = { x: 0, y: 0 };
  let gs = { x: 0, y: 0 };

  const jacHistory = [{ ...jac }];
  const gsHistory = [{ ...gs }];

  for (let k = 0; k < steps; k++) {
    jac = linJacobiStep(jac);
    gs = linGSStep(gs);

    jacHistory.push({ ...jac });
    gsHistory.push({ ...gs });
  }

  drawIterTitle(ctx, steps);
  drawIterPanel(ctx, 85, 105, "Jacobi", jac, false, "#4cc6ff");
  drawIterPanel(ctx, 495, 105, "Gauss-Seidel", gs, true, "#5ee38a");

  drawConvergenceStrip(ctx, 105, 420, 690, 65, jacHistory, gsHistory);

  const ex = linExactSolution();
  const jacErr = linError(jac);
  const gsErr = linError(gs);

  $("#linStats").innerHTML = `
    <div class="stat">
      <small>exact solution</small>
      <b>${fmt(ex.x, 3)}, ${fmt(ex.y, 3)}</b>
    </div>

    <div class="stat">
      <small>Jacobi x,y</small>
      <b>${fmt(jac.x, 3)}, ${fmt(jac.y, 3)}</b>
    </div>

    <div class="stat">
      <small>GS x,y</small>
      <b>${fmt(gs.x, 3)}, ${fmt(gs.y, 3)}</b>
    </div>

    <div class="stat">
      <small>Jacobi error</small>
      <b>${fmt(jacErr, 5)}</b>
    </div>

    <div class="stat">
      <small>GS error</small>
      <b>${fmt(gsErr, 5)}</b>
    </div>

    <div class="stat">
      <small>iteration</small>
      <b>${steps}</b>
    </div>
  `;
}

function drawIterTitle(ctx, steps) {
  text(ctx, "迭代法：Jacobi vs Gauss-Seidel", 70, 52, "#ffd45a", 22);

  text(
    ctx,
    "同一个线性方程组：4x + y = 7，x + 3y = 5。区别在于是否立刻使用刚算出的新值。",
    70,
    80,
    "rgba(234,240,255,.72)",
    14
  );

  text(
    ctx,
    `当前迭代次数：${steps}`,
    70,
    103,
    "rgba(234,240,255,.55)",
    13
  );
}

function drawIterPanel(ctx, x, y, title, obj, gsMode, accent) {
  const ex = linExactSolution();
  const err = linError(obj);

  roundRectFill(ctx, x, y, 320, 280, 24, "rgba(3,10,24,.56)");
  roundRectStroke(ctx, x, y, 320, 280, 24, "rgba(160,180,220,.18)", 1);

  text(ctx, title, x + 24, y + 38, "#ffffff", 22);

  if (gsMode) {
    text(ctx, "x_new uses y_old", x + 26, y + 82, "rgba(234,240,255,.58)", 14);
    text(ctx, "y_new uses x_new", x + 26, y + 108, "#5ee38a", 14);
  } else {
    text(ctx, "x_new uses y_old", x + 26, y + 82, "rgba(234,240,255,.58)", 14);
    text(ctx, "y_new uses x_old", x + 26, y + 108, "rgba(234,240,255,.58)", 14);
  }

  /*
    value circles
  */
  circle(ctx, x + 78, y + 168, 36, "rgba(94,227,138,.24)", {
    shadow: 10,
    stroke: "rgba(94,227,138,.55)",
    strokeWidth: 1.5
  });

  text(ctx, "x", x + 78, y + 175, "#ffffff", 21, "center");
  text(ctx, fmt(obj.x, 4), x + 142, y + 175, "#5ee38a", 18);

  circle(ctx, x + 78, y + 226, 36, "rgba(76,198,255,.22)", {
    shadow: 10,
    stroke: "rgba(76,198,255,.55)",
    strokeWidth: 1.5
  });

  text(ctx, "y", x + 78, y + 233, "#ffffff", 21, "center");
  text(ctx, fmt(obj.y, 4), x + 142, y + 233, "#4cc6ff", 18);

  /*
    mini error bar
  */
  const barX = x + 220;
  const barY = y + 156;
  const barH = 92;
  const maxErr = 2.2;
  const filled = clamp(err / maxErr, 0, 1) * barH;

  roundRectStroke(ctx, barX, barY, 22, barH, 10, "rgba(255,255,255,.18)", 1);

  roundRectFill(
    ctx,
    barX,
    barY + barH - filled,
    22,
    filled,
    10,
    accent
  );

  text(ctx, "error", barX + 11, barY - 10, "rgba(234,240,255,.55)", 12, "center");
  text(ctx, fmt(err, 3), barX + 11, barY + barH + 20, accent, 12, "center");

  /*
    exact target
  */
  text(
    ctx,
    `target: (${fmt(ex.x, 3)}, ${fmt(ex.y, 3)})`,
    x + 26,
    y + 266,
    "rgba(255,212,90,.78)",
    13
  );
}

function drawConvergenceStrip(ctx, x, y, w, h, jacHistory, gsHistory) {
  roundRectFill(ctx, x, y, w, h, 18, "rgba(255,255,255,.045)");
  roundRectStroke(ctx, x, y, w, h, 18, "rgba(255,255,255,.12)", 1);

  text(ctx, "误差收敛轨迹", x + 18, y + 27, "#ffffff", 15);

  const maxErr = Math.max(
    0.001,
    ...jacHistory.map(linError),
    ...gsHistory.map(linError)
  );

  const startX = x + 145;
  const endX = x + w - 30;
  const baseY = y + h / 2 + 10;

  line(ctx, startX, baseY, endX, baseY, "rgba(255,255,255,.16)", 1);

  function drawHistory(history, color, offsetY) {
    if (history.length === 1) {
      circle(ctx, startX, baseY + offsetY, 5, color);
      return;
    }

    const pts = history.map((v, i) => {
      const t = i / (history.length - 1);
      const px = startX + t * (endX - startX);
      const e = linError(v);
      const py = baseY + offsetY - 28 * (1 - e / maxErr);

      return [px, py];
    });

    polyline(ctx, pts, color, 2.5);
    circle(ctx, pts[pts.length - 1][0], pts[pts.length - 1][1], 5, color);
  }

  drawHistory(jacHistory, "#4cc6ff", -5);
  drawHistory(gsHistory, "#5ee38a", 10);

  text(ctx, "Jacobi", x + 82, y + 48, "#4cc6ff", 13);
  text(ctx, "GS", x + 82, y + 66, "#5ee38a", 13);
}

/* =========================================================
   EVENTS
   ========================================================= */

["linSteps", "linView"].forEach(id => {
  $("#" + id).addEventListener("input", updateLinear);
});

updateLinear();