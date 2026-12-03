// 플라스틱 장면 — 그림(2D)
// 기준: 생활폐기물 분리배출 누리집(분리의 정석, 분리배출.kr) '플라스틱류'
//   내용물 비우고 헹구기 → 이물질·부속품(펌프 등) 떼기 → 재질 구분 없이 플라스틱 수거함 → 유색 페트병도 플라스틱 수거함
// 그림: img/scene/plastic/*.webp (샴푸 통 · 펌프 · 식품 용기 · 초록 페트병 · 수거함). 수거함은 페트병 수거함 그림의 색만 바꾼 것(보라)
import { clamp01, smooth, easeInOut, lerp, tiltCurve, wobble, bounceDrop } from "./eco3d-util.js?v=20261114b";
import { sfx, hit } from "./eco3d-sound.js?v=20261129a";
import { put, shadow as shade, dropsEmit, dropsDraw, binLabelOn, clipBelowRim } from "./eco2d-util.js?v=20261116c";

const D = "img/scene/plastic/";
// 그림 조각 원래 크기. PUMP.cap = 펌프 그림 위에서 나사 뚜껑 아랫선까지, BOTTLE.neck = 통 그림 위에서 나사 입구 아랫선까지
const BOTTLE = { w: 167, h: 400, neck: 34 };
const PUMP = { w: 98, h: 360, cap: 122 };
const TUB = { w: 340, h: 200 };
const PET = { w: 130, h: 440 };
const BIN = { w: 362, h: 440, lip: 72, label: { x: 140, y: 139, w: 162, h: 87 } };   // lip: 입구 앞쪽 테두리 윗선
const FAUCET = { w: 246, h: 300, spout: { x: 22, y: 104 } };

// 장면 배치 (설계 크기 820×760 기준, eco2d.js)
const GY = 700;                      // 바닥선
const BX = 200, KB = 330 / BOTTLE.h; // 샴푸 통 자리 · 배율(높이 330)
const TX = 440, KT = 250 / TUB.w;    // 식품 용기 자리 · 배율(폭 250)
const KP = KB;                       // 펌프는 통과 같은 배율
const PX = 345, KE = 380 / PET.h;    // 초록 페트병 자리 · 배율(높이 380)
const BIN_X = 655, KN = 370 / BIN.h; // 수거함 자리 · 배율(높이 370)
const KF = 1.5;                      // 수도꼭지 배율
const FX = TX + 10 + (FAUCET.w / 2 - FAUCET.spout.x) * KF;   // 꼭지 끝이 용기 가운데 조금 오른쪽 위에 오는 자리
const PUMP_REST = [125, GY - 6, -1.36];   // 떼어 낸 펌프가 눕는 자리(가운데 x, 아랫선 y, 기울기)
const WATER = "rgba(150,205,240,0.8)";
const HOP_TUB = [0.26, 0.56], HOP_BOTTLE = [0.5, 0.8], HOP_PET = [0.5, 0.85];   // 수거함으로 뛰어드는 때

export default {
  kind: "2d",
  // rinse 1 = 용기를 헹굼, part 1 = 펌프를 떼어 냄, bin 1 = 용기 · 통을 수거함에 넣음, pet 1 = 유색 페트병도 수거함에 넣음
  states: [
    { rinse: 0, part: 0, bin: 0, pet: 0 },
    { rinse: 1, part: 0, bin: 0, pet: 0 },
    { rinse: 1, part: 1, bin: 0, pet: 0 },
    { rinse: 1, part: 1, bin: 1, pet: 0 },
    { rinse: 1, part: 1, bin: 1, pet: 1 }
  ],
  moves: [null, [["rinse", 3.4]], [["part", 2.2]], [["bin", 2.8]], [["pet", 2.8]]],
  images: { bottle: D + "bottle.webp", pump: D + "pump.webp", tub: D + "tub.webp", pet: D + "colorpet.webp", bin: D + "bin.webp", faucet: "img/scene/common/faucet.webp" },
  draw: draw
};

function draw(ctx, v, s) {
  const img = s.img;
  sounds(v);
  const bw = BOTTLE.w * KB, bh = BOTTLE.h * KB, tw = TUB.w * KT, th = TUB.h * KT, ew = PET.w * KE, eh = PET.h * KE;
  const r = v.$key === "rinse" ? v.$p : 0;   // 헹구는 동작은 그 단계가 진행 중일 때만
  const p = v.part, b = v.bin, c = v.pet;

  // ── 수거함: 3단계에 오른쪽 화면 밖에서 들어오고(s.side, eco2d.js), 물건이 들어갈 때마다 출렁 ──
  const binIn = easeInOut(smooth(0, 0.22, b));
  const binX = lerp(1180 + s.side, BIN_X, binIn);
  const nw = BIN.w * KN, nh = BIN.h * KN;
  const squash = wobble(clamp01((b - HOP_TUB[1]) / 0.12), 2) + wobble(clamp01((b - HOP_BOTTLE[1]) / 0.12), 2) + wobble(clamp01((c - HOP_PET[1]) / 0.12), 2);
  const binSy = 1 - squash * 0.05;
  const bin = { x: binX, top: GY - nh * binSy, lip: GY - nh * binSy + BIN.lip * KN, sy: binSy };
  if (b > 0) {
    shade(ctx, binX, GY, nw * 1.05, binIn);
    put(ctx, img.bin, binX, GY, nw, nh, { sy: binSy });
    binLabelOn(ctx, "item.plastic", binX, GY, { sy: binSy }, binX - nw / 2 + BIN.label.x * KN, GY - nh + BIN.label.y * KN, BIN.label.w * KN, BIN.label.h * KN, "#5b3fa6");
  }

  // ── 1단계 수도꼭지(용기 뒤) ──
  if (r > 0) drawFaucet(ctx, img, s, r);

  // ── 식품 용기: 헹군 물을 왼쪽으로 기울여 쏟음 → 3단계에 수거함으로 ──
  const ut = clamp01((b - HOP_TUB[0]) / (HOP_TUB[1] - HOP_TUB[0]));
  if (ut > 0) {
    if (ut < 1) hopIn(ctx, img.tub, tw, th, TX, GY, ut, bin, 0.62);
  } else {
    const rq = clamp01((r - 0.55) / 0.45);
    const tp = rq > 0 ? tiltCurve(rq) : 0;
    const ang = -1.25 * tp, lift = 110 * Math.max(tp, 0);
    const cx = TX - 20 * tp, cy = GY - th / 2 - lift;   // 회전축(용기 가운데)
    shade(ctx, TX, GY, tw * 1.1, 1 - 0.45 * Math.max(tp, 0));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.drawImage(img.tub, -tw / 2, -th / 2, tw, th);
    ctx.restore();
    // 쏟는 자리: 용기 왼쪽 위 테두리
    const mx = -tw / 2 + 14, my = -th / 2 + 10;
    const ox = cx + mx * Math.cos(ang) - my * Math.sin(ang), oy = cy + mx * Math.sin(ang) + my * Math.cos(ang);
    if (rq > 0.36 && rq < 0.72) dropsEmit(s, ox, oy, { vx: -40, vy: 60, spread: 12 });
  }

  // ── 샴푸 통 + 펌프 ──
  const ub = clamp01((b - HOP_BOTTLE[0]) / (HOP_BOTTLE[1] - HOP_BOTTLE[0]));
  const pw = PUMP.w * KP, ph = PUMP.h * KP;
  const neckY = GY - bh + BOTTLE.neck * KB;          // 통의 나사 입구 아랫선
  const seatTop = neckY - PUMP.cap * KP;             // 꽂혀 있을 때 펌프 그림의 윗선
  const liftK = easeInOut(clamp01((p - 0.1) / 0.32));   // 0.1~0.42 위로 뽑힘
  const fly = clamp01((p - 0.44) / 0.4);                // 0.44~0.84 왼쪽 바닥으로 날아가 눕음
  const pumpTop = seatTop - liftK * (ph - PUMP.cap * KP + 24);
  const jolt = p > 0 && p < 0.14 ? Math.sin(Math.PI * p / 0.14) * 0.03 : 0;   // 뽑기 전 움찔
  // 꽂혀 있거나 뽑히는 동안: 빨대 관은 통 뒤에(통에 가려짐)
  if (fly <= 0) put(ctx, img.pump, BX, pumpTop + ph, pw, ph);
  if (ub <= 0) {
    shade(ctx, BX, GY, bw * 1.25, 1);
    put(ctx, img.bottle, BX, GY, bw, bh, { rot: jolt });
  } else if (ub < 1) hopIn(ctx, img.bottle, bw, bh, BX, GY, ub, bin, 0.6);
  if (fly <= 0) {
    // 펌프 머리와 나사 뚜껑은 통 앞에(나사 입구를 덮음)
    ctx.save();
    ctx.beginPath();
    ctx.rect(BX - pw, pumpTop - 10, pw * 2, PUMP.cap * KP + 10);
    ctx.clip();
    put(ctx, img.pump, BX, pumpTop + ph, pw, ph);
    ctx.restore();
  } else {
    // 날아가 눕는 펌프: 다 떼어 낸 뒤에는 조금 흐리게(플라스틱 수거함에 넣지 않는 것)
    const e = easeInOut(fly);
    const x0 = BX, y0 = seatTop - (ph - PUMP.cap * KP + 24) + ph / 2;   // 다 뽑힌 자리(펌프 가운데)
    const x1 = PUMP_REST[0] + 60, y1 = PUMP_REST[1] - pw / 2;
    const x = lerp(x0, x1, e), y = lerp(y0, y1, e) - 4 * fly * (1 - fly) * 90;
    const settle = wobble(clamp01((p - 0.84) / 0.16), 2);
    if (fly >= 1) shade(ctx, x1, GY, ph * 0.9, 0.7);
    ctx.save();
    ctx.globalAlpha = 1 - 0.4 * smooth(0.86, 1, p);
    ctx.translate(x, y);
    ctx.rotate(PUMP_REST[2] * e + settle * 0.08);
    ctx.drawImage(img.pump, -pw / 2, -ph / 2, pw, ph);
    ctx.restore();
  }

  // ── 4단계 초록 페트병: 위에서 떨어져 서고 → 수거함으로 ──
  if (c > 0) {
    const t = clamp01(c / 0.3);
    const ue = clamp01((c - HOP_PET[0]) / (HOP_PET[1] - HOP_PET[0]));
    if (ue <= 0) {
      const dy = bounceDrop(t) * 400, landK = t > 0.58 && t < 0.8 ? Math.sin(Math.PI * (t - 0.58) / 0.22) : 0;
      const sy = 1 - landK * 0.08;
      shade(ctx, PX, GY, ew * 1.5 * (1 - dy / 640), smooth(0, 0.1, t));
      put(ctx, img.pet, PX, GY - dy, ew, eh, { sx: 1 / Math.sqrt(sy), sy: sy, alpha: smooth(0, 0.08, t), rot: wobble(clamp01((c - 0.3) / 0.2), 2) * 0.06 });
    } else if (ue < 1) hopIn(ctx, img.pet, ew, eh, PX, GY, ue, bin, 0.6);
  }
  dropsDraw(ctx, s, GY, WATER);
}

// 수거함으로 뛰어들기: 포물선으로 입구 위까지 떴다가, 앞쪽 테두리 아래로 내려간 부분은 가려짐
function hopIn(ctx, im, w, h, hx, hgy, u, bin, small) {
  const e = easeInOut(u), sc = lerp(1, small, smooth(0, 0.6, u));
  const endY = bin.lip + h * sc + 10;         // 끝: 다 들어간 자리(물건 아랫선)
  const peak = bin.top - 36;                  // 가장 높이 뜬 자리(물건 아랫선)
  const x = lerp(hx, bin.x - 8, e);
  const y = lerp(hgy, endY, e) - 4 * u * (1 - u) * (lerp(hgy, endY, 0.5) - peak);
  shade(ctx, hx, hgy, w * 1.1, 1 - smooth(0, 0.25, u));
  ctx.save();
  if (u > 0.55) clipBelowRim(ctx, bin.x - BIN.w * KN / 2, bin.top, KN, KN * bin.sy);
  put(ctx, im, x, y, w * sc, h * sc, { rot: Math.sin(Math.PI * u) * 0.32 });
  ctx.restore();
}

// 수도꼭지: 0~0.12 오른쪽에서 들어옴 → 0.14~0.44 물줄기가 용기 안으로 → 0.45~0.55 오른쪽으로 나감
function drawFaucet(ctx, img, s, r) {
  const inK = easeInOut(smooth(0, 0.12, r)), outK = easeInOut(smooth(0.45, 0.55, r));
  if (outK >= 1) return;
  const far = 600 + s.side;   // 가로로 긴 칸에서도 화면 밖에서 들어오고 화면 밖으로 나감(eco2d.js)
  const x = FX + (1 - inK) * far + outK * far;
  const w = FAUCET.w * KF, h = FAUCET.h * KF;
  const left = x - w / 2, top = GY - h;
  shade(ctx, x + 40 * KF, GY, 120 * KF, inK * (1 - outK));
  ctx.drawImage(img.faucet, left, top, w, h);
  const sx = left + FAUCET.spout.x * KF, sy = top + FAUCET.spout.y * KF;
  const bottom = GY - 26;   // 용기 바닥
  const on = smooth(0.12, 0.16, r), off = smooth(0.42, 0.46, r);
  if (on > off) {
    const y0 = lerp(sy, bottom, off), y1 = lerp(sy, bottom, on);
    const g = ctx.createLinearGradient(sx - 9, 0, sx + 9, 0);
    g.addColorStop(0, "rgba(140,200,240,0.55)");
    g.addColorStop(0.45, "rgba(235,248,255,0.9)");
    g.addColorStop(1, "rgba(120,185,230,0.6)");
    ctx.fillStyle = g;
    const wob = Math.sin(s.t * 40) * 0.8;
    ctx.beginPath();
    ctx.moveTo(sx - 8, y0);
    ctx.lineTo(sx + 8, y0);
    ctx.lineTo(sx + 6 + wob, y1);
    ctx.lineTo(sx - 6 + wob, y1);
    ctx.fill();
    if (on >= 1 && off <= 0) dropsEmit(s, sx, bottom, { vx: 0, vy: -110, spread: 18, every: 0.06, r: 2 });
  }
}

function sounds(v) {
  if (hit(v, "rinse", 0.02)) sfx.play("slide");       // 수도꼭지 들어옴
  if (hit(v, "rinse", 0.15)) sfx.play("water");       // 물줄기
  if (hit(v, "rinse", 0.7)) sfx.play("pour");         // 헹군 물 쏟기
  if (hit(v, "part", 0.12)) sfx.play("pop");          // 펌프 뽑힘
  if (hit(v, "part", 0.84)) sfx.play("tap");          // 펌프가 바닥에 톡
  if (hit(v, "bin", 0.02)) sfx.play("roll", 0.8);     // 수거함 들어옴
  if (hit(v, "bin", HOP_TUB[1]) || hit(v, "bin", HOP_BOTTLE[1])) sfx.play("thud");   // 수거함에 쏙
  if (hit(v, "bin", 0.95)) sfx.play("chime");
  if (hit(v, "pet", 0.18)) sfx.play("tap");           // 페트병이 내려앉음
  if (hit(v, "pet", HOP_PET[1])) sfx.play("thud");
  if (hit(v, "pet", 0.95)) sfx.play("chime");
}
