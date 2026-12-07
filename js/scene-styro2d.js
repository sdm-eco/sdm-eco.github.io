// 스티로폼 장면 — 그림(2D)
// 기준: 생활폐기물 분리배출 누리집(분리의 정석, 분리배출.kr) '발포합성수지(스티로폼 등)'
//   부착상표 · 테이프 등 다른 재질 떼기 → 색 구분 없이(유색도) → 스티로폼끼리 배출
// 그림: img/scene/styro/*.webp (상자 · 흰 식품 받침 · 분홍 과일 받침). 테이프 · 운송장 · 완료 표시는 그림이 없어 도형으로 그림
import { clamp01, smooth, easeInOut, backOut, lerp, wobble, bounceDrop } from "./eco3d-util.js?v=20261114b";
import { sfx, hit } from "./eco3d-sound.js?v=20261129a";
import { put, shadow as shade } from "./eco2d-util.js?v=20261207a";

const D = "img/scene/styro/";
const BOX = { w: 460, h: 343 }, TRAY = { w: 320, h: 152 }, NET = { w: 320, h: 166 };   // 그림 조각 원래 크기

// 장면 배치 (설계 크기 820×760 기준, eco2d.js)
const GY = 700;                         // 바닥선
const BX = 270, KB = 370 / BOX.w;       // 상자 자리 · 배율(폭 370)
const BX3 = 410;                        // 3단계: 상자가 가운데로 옴
const NX = 640, KN = 250 / NET.w;       // 과일 받침(분홍) 자리 · 배율
const TRX = 630, KR = 250 / TRAY.w;     // 식품 받침(흰색) 자리: 과일 받침 위에 얹힘
const HOP_TRAY = [0.12, 0.5], HOP_NET = [0.4, 0.8];   // 3단계에 상자 위로 올라가는 때

export default {
  kind: "2d",
  // peel 1 = 테이프 · 운송장을 뗌, gather 1 = 색 구분 없이 모음, out 1 = 스티로폼끼리 쌓아 내놓음
  states: [
    { peel: 0, gather: 0, out: 0 },
    { peel: 1, gather: 0, out: 0 },
    { peel: 1, gather: 1, out: 0 },
    { peel: 1, gather: 1, out: 1 }
  ],
  moves: [null, [["peel", 2.6]], [["gather", 2.4]], [["out", 2.6]]],
  images: { box: D + "box.webp", tray: D + "tray.webp", net: D + "net.webp" },
  draw: draw
};

function draw(ctx, v, s) {
  const img = s.img;
  sounds(v);
  const p = v.peel, g = v.gather, o = v.out;
  const bw = BOX.w * KB, bh = BOX.h * KB, nw = NET.w * KN, nh = NET.h * KN, tw = TRAY.w * KR, th = TRAY.h * KR;

  // ── 상자: 3단계에 가운데로 옮겨 가고, 받침이 얹힐 때마다 살짝 눌림 ──
  const slide = easeInOut(clamp01(o / 0.3));
  const bx = lerp(BX, BX3, slide);
  const press = wobble(clamp01((o - HOP_TRAY[1]) / 0.12), 2) + wobble(clamp01((o - HOP_NET[1]) / 0.12), 2);
  const tug = p > 0.06 && p < 0.2 ? Math.sin(Math.PI * (p - 0.06) / 0.14) * 0.012 : 0;   // 테이프를 뗄 때 움찔
  const bsy = 1 - press * 0.03;
  shade(ctx, bx, GY, bw * 1.1, 1);
  put(ctx, img.box, bx, GY, bw, bh, { sy: bsy, rot: tug });
  const topY = GY - bh * bsy * 0.9;   // 상자 뚜껑 윗면(받침이 얹히는 높이)

  // ── 1단계: 테이프가 왼쪽 위로 뜯겨 나가고, 이어서 운송장이 팔랑팔랑 떨어짐 ──
  if (p < 1) {
    const tp = easeInOut(clamp01((p - 0.08) / 0.4));
    if (tp < 1) tape(ctx, bx - bw * 0.02 - 190 * tp, GY - bh * 0.69 - 150 * tp + 260 * tp * tp, bw * 0.86, -0.02 - 0.9 * tp, 1 - smooth(0.7, 1, tp), tp);
    const lp = clamp01((p - 0.46) / 0.44), le = easeInOut(lp);
    if (lp < 1) waybill(ctx, bx + bw * 0.2 + 120 * le + Math.sin(lp * 11) * 16 * (1 - lp), GY - bh * 0.34 + 250 * le * le, 0.04 + Math.sin(lp * 9) * 0.5 * lp + 0.9 * le, 1 - smooth(0.75, 1, lp));
  }

  // ── 2단계: 분홍 과일 받침, 흰 식품 받침이 차례로 떨어져 포개짐 → 3단계: 하나씩 상자 위로 ──
  if (g > 0) {
    const tn = clamp01(g / 0.5), tt = clamp01((g - 0.32) / 0.5);
    const ut = clamp01((o - HOP_TRAY[0]) / (HOP_TRAY[1] - HOP_TRAY[0])), un = clamp01((o - HOP_NET[0]) / (HOP_NET[1] - HOP_NET[0]));
    const land = function (t) { return t > 0.58 && t < 0.8 ? Math.sin(Math.PI * (t - 0.58) / 0.22) : 0; };
    const restTrayY = GY - nh * 0.5;          // 과일 받침 위에 얹힌 식품 받침의 아랫선
    const onBoxTray = topY + th * 0.34;       // 상자 위에 놓인 식품 받침의 아랫선
    const onBoxNet = onBoxTray - th * 0.42;   // 그 위에 놓인 과일 받침의 아랫선
    // 식품 받침(흰색): 상자 위로 먼저 올라감
    const tray = function () {
      if (tt <= 0) return;
      if (ut <= 0) {
        const dy = bounceDrop(tt) * 420, sy = 1 - land(tt) * 0.1;
        put(ctx, img.tray, TRX, restTrayY - dy, tw, th, { sx: 1 / Math.sqrt(sy), sy: sy, alpha: smooth(0, 0.08, tt), rot: -0.05 });
      } else hop(ctx, img.tray, tw, th, TRX, restTrayY, bx - 6, onBoxTray, ut, -0.05, wobble(clamp01((o - HOP_NET[1]) / 0.12), 2) * 0.03);
    };
    // 과일 받침(분홍)
    const net = function () {
      if (un <= 0) {
        const dy = bounceDrop(tn) * 420, sy = 1 - land(tn) * 0.1 - wobble(clamp01((g - 0.62) / 0.14), 2) * 0.03;
        shade(ctx, NX, GY, nw * 1.1 * (1 - dy / 640), smooth(0, 0.1, tn));
        put(ctx, img.net, NX, GY - dy, nw, nh, { sx: 1 / Math.sqrt(sy), sy: sy, alpha: smooth(0, 0.08, tn) });
      } else hop(ctx, img.net, nw, nh, NX, GY, bx + 4, onBoxNet, un, 0, 0);
    };
    // 포개진 차례대로 그림: 바닥에 있을 때는 과일 받침이 아래, 상자 위에서는 식품 받침이 아래
    if (ut > 0) { tray(); net(); } else { net(); tray(); }
    // 다 쌓이면 초록 완료 표시가 톡
    const done = backOut(clamp01((o - 0.86) / 0.12));
    if (done > 0) check(ctx, bx + bw * 0.4, onBoxNet - nh - 6, 30 * done);
  }
}

// 한 자리에서 다른 자리로 폴짝(둘 다 그림 아랫선 가운데 기준)
function hop(ctx, im, w, h, x0, y0, x1, y1, u, rot0, squash) {
  const e = easeInOut(u), sy = 1 - squash;
  const x = lerp(x0, x1, e), y = lerp(y0, y1, e) - 4 * u * (1 - u) * 130;
  put(ctx, im, x, y, w, h, { rot: rot0 * (1 - e) + Math.sin(Math.PI * u) * -0.22, sy: sy, sx: 1 / Math.sqrt(sy) });
}

// 테이프: 반투명한 누런 띠. (x, y) = 띠 가운데, curl = 뜯겨 말리는 정도
function tape(ctx, x, y, w, rot, alpha, curl) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1 - 0.35 * curl, 1);
  ctx.fillStyle = "rgba(205,160,88,0.82)";
  ctx.fillRect(-w / 2, -13, w, 26);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(-w / 2, -13, w, 6);
  ctx.restore();
}

// 택배 운송장: 흰 종이에 줄 몇 개와 막대 무늬. (x, y) = 가운데
function waybill(ctx, x, y, rot, alpha) {
  if (alpha <= 0.01) return;
  const w = 96, h = 64;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = "#fffdf6";
  ctx.strokeStyle = "#c9c2ad";
  ctx.lineWidth = 1.5;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = "#8d9aa3";
  ctx.fillRect(-w / 2 + 10, -h / 2 + 10, 50, 5);
  ctx.fillRect(-w / 2 + 10, -h / 2 + 21, 36, 5);
  ctx.fillStyle = "#3d4a52";
  for (let i = 0; i < 12; i++) ctx.fillRect(-w / 2 + 10 + i * 6.4, h / 2 - 26, i % 3 === 1 ? 4 : 2.4, 16);
  ctx.restore();
}

// 완료 표시: 초록 동그라미 안 흰 체크
function check(ctx, x, y, r) {
  if (r <= 0.5) return;
  ctx.save();
  ctx.fillStyle = "#2e9d5b";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = r * 0.22;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y + r * 0.02);
  ctx.lineTo(x - r * 0.1, y + r * 0.34);
  ctx.lineTo(x + r * 0.46, y - r * 0.3);
  ctx.stroke();
  ctx.restore();
}

function sounds(v) {
  if (hit(v, "peel", 0.1)) sfx.play("peel");          // 테이프 찌익
  if (hit(v, "peel", 0.48)) sfx.play("paper");        // 운송장 팔랑
  if (hit(v, "gather", 0.3) || hit(v, "gather", 0.62)) sfx.play("tap");   // 받침이 내려앉음
  if (hit(v, "out", 0.02)) sfx.play("slide");         // 상자가 가운데로
  if (hit(v, "out", HOP_TRAY[1]) || hit(v, "out", HOP_NET[1])) sfx.play("tap");   // 상자 위에 톡
  if (hit(v, "out", 0.9)) sfx.play("chime");
}
