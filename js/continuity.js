let carTimer = null;

/* =========================================================
   Continuity Lab
   C0 / C1 / C2 / C3 Road Smoothness Visualizer
   ========================================================= */

/*
  左侧道路统一为：
  yL = x + 0.28x²

  在 x = 0 处：
  yL(0)   = 0
  yL'(0)  = 1
  yL''(0) = 0.56
  yL'''(0)= 0
*/
function roadY(x, level) {
  if (x <= 0) {
    return x + 0.28 * x * x;
  }

  /*
    level 0: C0
    只保证位置连续：
    yR(0) = yL(0)
    但 slope 不同。

    yR = 0.35x - 0.25x²
  */
  if (level === 0) {
    return 0.35 * x - 0.25 * x * x;
  }

  /*
    level 1: C1
    保证位置 + 斜率连续：
    yR(0)  = yL(0)
    yR'(0) = yL'(0)
    但 curvature 不同。

    yR = x - 0.25x²
  */
  if (level === 1) {
    return x - 0.25 * x * x;
  }

  /*
    level 2: C2
    保证位置 + 斜率 + 曲率连续：
    yR(0)   = yL(0)
    yR'(0)  = yL'(0)
    yR''(0) = yL''(0)
    但三阶导不同。

    yR = x + 0.28x² - 0.045x³
  */
  if (level === 2) {
    return x + 0.28 * x * x - 0.045 * x * x * x;
  }

  /*
    level 3: C3
    保证位置 + 斜率 + 曲率 + 三阶导连续。
    为了让 C3 显得明显，这里右侧使用和左侧同阶连接：
    yR = x + 0.28x²

    这样在 x=0 处：
    y, y', y'', y''' 全部连续。
  */
  return x + 0.28 * x * x;
}

function roadDY(x, level) {
  const e = 0.001;
  return (roadY(x + e, level) - roadY(x - e, level)) / (2 * e);
}

function roadD2Y(x, level) {
  const e = 0.001;
  return (roadY(x + e, level) - 2 * roadY(x, level) + roadY(x - e, level)) / (e * e);
}

function roadD3Y(x, level) {
  const e = 0.01;
  return (
    roadY(x + 2 * e, level) -
    2 * roadY(x + e, level) +
    2 * roadY(x - e, level) -
    roadY(x - 2 * e, level)
  ) / (2 * e * e * e);
}

function leftValueAtJoin() {
  return {
    y: roadY(-0.0001, 3),
    dy: roadDY(-0.0001, 3),
    d2: roadD2Y(-0.0001, 3),
    d3: roadD3Y(-0.0001, 3)
  };
}

function rightValueAtJoin(level) {
  return {
    y: roadY(0.0001, level),
    dy: roadDY(0.0001, level),
    d2: roadD2Y(0.0001, level),
    d3: roadD3Y(0.0001, level)
  };
}

function continuityLabel(level) {
  const labels = [
    "C0：只保证位置连续，斜率可能突然变化",
    "C1：位置和斜率连续，车身方向不会突然跳变",
    "C2：位置、斜率、曲率连续，转弯更平顺",
    "C3：位置、斜率、曲率和曲率变化也连续，最平滑"
  ];

  return labels[level] ?? labels[0];
}

function continuityShort(level) {
  const labels = [
    "只连上了路面，但方向不顺",
    "方向连续，但弯曲程度仍可能突变",
    "弯曲程度连续，驾驶感觉明显更顺",
    "曲率变化也连续，过渡最自然"
  ];

  return labels[level] ?? labels[0];
}

function updateContinuity() {
  const level = +$("#contLevel").value;
  const pos = +$("#carPos").value;

  $("#carPosL").textContent = fmt(pos, 2);

  const ctx = ctx2("contCanvas");
  clear(ctx);

  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  const p = 70;
  const X = x => p + (x + 4) / 8 * (w - 2 * p);
  const Y = y => h / 2 - y * 65;

  grid(ctx, 55);

  drawRoadBackground(ctx, w, h, p);
  drawRoad(ctx, X, Y, level);
  drawJoinGuides(ctx, X, Y, level);
  drawCar(ctx, X, Y, pos, level);
  drawContinuityText(ctx, level);

  updateContinuityStats(level, pos);
}

function drawRoadBackground(ctx, w, h, p) {
  text(ctx, "left piece", p, 42, "rgba(255,212,90,.85)", 15);
  text(ctx, "right piece", w - p - 95, 42, "rgba(76,198,255,.85)", 15);

  line(ctx, p, h / 2, w - p, h / 2, "rgba(255,255,255,.08)", 1);
}

function drawRoad(ctx, X, Y, level) {
  ctx.save();

  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  /*
    左侧道路
  */
  ctx.strokeStyle = "#ffd45a";
  ctx.beginPath();

  for (let x = -4; x <= 0.001; x += 0.02) {
    const y = roadY(x, level);

    if (x <= -3.999) {
      ctx.moveTo(X(x), Y(y));
    } else {
      ctx.lineTo(X(x), Y(y));
    }
  }

  ctx.stroke();

  /*
    右侧道路
  */
  ctx.strokeStyle = "#4cc6ff";
  ctx.beginPath();

  for (let x = 0; x <= 4.001; x += 0.02) {
    const y = roadY(x, level);

    if (x <= 0.001) {
      ctx.moveTo(X(x), Y(y));
    } else {
      ctx.lineTo(X(x), Y(y));
    }
  }

  ctx.stroke();

  ctx.restore();
}

function drawJoinGuides(ctx, X, Y, level) {
  const joinX = X(0);
  const joinY = Y(0);

  circle(ctx, joinX, joinY, 8, "#ffffff", {
    shadow: 12,
    stroke: "rgba(255,255,255,.75)",
    strokeWidth: 2
  });

  /*
    连接点左右切线
    C0 时两边切线角度明显不同。
    C1 及以上时两边切线重合。
  */
  const leftSlope = roadDY(-0.001, level);
  const rightSlope = roadDY(0.001, level);

  drawTangentAt(ctx, X, Y, -0.001, leftSlope, "#ffd45a");
  drawTangentAt(ctx, X, Y, 0.001, rightSlope, "#4cc6ff");

  text(ctx, "join point x = 0", joinX + 12, joinY - 12, "#ffffff", 14);
}

function drawTangentAt(ctx, X, Y, x, slope, color) {
  const len = 0.9;

  const x1 = x - len / 2;
  const x2 = x + len / 2;

  const y0 = roadY(x, +$("#contLevel").value);
  const y1 = y0 + slope * (x1 - x);
  const y2 = y0 + slope * (x2 - x);

  line(
    ctx,
    X(x1),
    Y(y1),
    X(x2),
    Y(y2),
    color,
    2,
    [7, 7]
  );
}

function drawCar(ctx, X, Y, pos, level) {
  const y = roadY(pos, level);
  const dy = roadDY(pos, level);

  /*
    canvas 的 y 轴向下，所以角度要取 -dy。
  */
  const ang = Math.atan(-dy);

  ctx.save();

  ctx.translate(X(pos), Y(y));
  ctx.rotate(ang);

  /*
    车身
  */
  ctx.fillStyle = "#5ee38a";
  ctx.beginPath();
  ctx.roundRect(-22, -10, 44, 20, 6);
  ctx.fill();

  /*
    车顶
  */
  ctx.fillStyle = "#b8ffd0";
  ctx.beginPath();
  ctx.roundRect(-9, -21, 18, 11, 4);
  ctx.fill();

  /*
    轮子
  */
  ctx.fillStyle = "#061020";
  ctx.beginPath();
  ctx.arc(-13, 11, 4, 0, Math.PI * 2);
  ctx.arc(13, 11, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  /*
    当前车的切线方向
  */
  const len = 0.75;
  line(
    ctx,
    X(pos - len / 2),
    Y(y - dy * len / 2),
    X(pos + len / 2),
    Y(y + dy * len / 2),
    "rgba(94,227,138,.75)",
    3
  );
}

function drawContinuityText(ctx, level) {
  text(ctx, continuityLabel(level), 70, 42, "#ffd45a", 17);

  const ruleText = [
    "C0 checks: y 左 = y 右",
    "C1 checks: y 和 y′ 都连续",
    "C2 checks: y、y′、y″ 都连续",
    "C3 checks: y、y′、y″、y‴ 都连续"
  ];

  text(ctx, ruleText[level], 70, 66, "rgba(234,240,255,.75)", 14);
}

function updateContinuityStats(level, pos) {
  const L = leftValueAtJoin();
  const R = rightValueAtJoin(level);

  const dy = roadDY(pos, level);
  const d2 = roadD2Y(pos, level);

  const posJump = Math.abs(L.y - R.y);
  const slopeJump = Math.abs(L.dy - R.dy);
  const curvatureJump = Math.abs(L.d2 - R.d2);
  const thirdJump = Math.abs(L.d3 - R.d3);

  $("#contSee").textContent = continuityShort(level);

  $("#contStats").innerHTML = `
    <div class="stat">
      <small>continuity</small>
      <b>C${level}</b>
    </div>

    <div class="stat">
      <small>position jump</small>
      <b>${fmt(posJump, 4)}</b>
    </div>

    <div class="stat">
      <small>slope jump</small>
      <b>${fmt(slopeJump, 4)}</b>
    </div>

    <div class="stat">
      <small>curvature jump</small>
      <b>${fmt(curvatureJump, 4)}</b>
    </div>

    <div class="stat">
      <small>third-derivative jump</small>
      <b>${fmt(thirdJump, 4)}</b>
    </div>

    <div class="stat">
      <small>car slope</small>
      <b>${fmt(dy, 3)}</b>
    </div>

    <div class="stat">
      <small>car curvature</small>
      <b>${fmt(d2, 3)}</b>
    </div>
  `;
}

function playCar() {
  clearInterval(carTimer);

  $("#carPos").value = -4;
  updateContinuity();

  carTimer = setInterval(() => {
    let v = +$("#carPos").value + 0.045;

    if (v > 4) {
      clearInterval(carTimer);
      carTimer = null;
      return;
    }

    $("#carPos").value = v;
    updateContinuity();
  }, 35);
}

function resetContinuity() {
  clearInterval(carTimer);
  carTimer = null;

  $("#contLevel").value = 0;
  $("#carPos").value = 0;

  updateContinuity();
}

$("#playCar").addEventListener("click", playCar);
$("#resetContinuity").addEventListener("click", resetContinuity);

["contLevel", "carPos"].forEach(id => {
  $("#" + id).addEventListener("input", () => {
    clearInterval(carTimer);
    carTimer = null;
    updateContinuity();
  });
});

updateContinuity();