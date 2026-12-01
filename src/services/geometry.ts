import type { GridMode, InkPoint, MeasureUnit, PageCalibration } from '../types/annotation';

export function snapPointToGrid(
  u: number,
  v: number,
  gridMode: GridMode,
  aspectRatio = 1.414
): { u: number; v: number } {
  if (gridMode === 'none') return { u, v };
  const stepX = gridMode === 'metric' ? 0.025 : 0.04;
  const stepY = stepX * aspectRatio;
  if (gridMode === 'isometric') {
    const snappedU = Math.round(u / stepX) * stepX;
    const snappedV = Math.round(v / (stepY * 0.866)) * (stepY * 0.866);
    return {
      u: Math.max(0, Math.min(1, snappedU)),
      v: Math.max(0, Math.min(1, snappedV)),
    };
  }
  return {
    u: Math.max(0, Math.min(1, Math.round(u / stepX) * stepX)),
    v: Math.max(0, Math.min(1, Math.round(v / stepY) * stepY)),
  };
}

export function snapAnglePoint(
  start: InkPoint,
  end: InkPoint,
  aspectRatio = 1.414,
  angleStepDeg = 45
): InkPoint {
  const dx = end.u - start.u;
  const dy = (end.v - start.v) / aspectRatio;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.0001) return end;
  const angle = Math.atan2(dy, dx);
  const stepRad = (angleStepDeg * Math.PI) / 180;
  const snapped = Math.round(angle / stepRad) * stepRad;
  return {
    ...end,
    u: Math.max(0, Math.min(1, start.u + Math.cos(snapped) * dist)),
    v: Math.max(0, Math.min(1, start.v + Math.sin(snapped) * dist * aspectRatio)),
  };
}

export function computeCalibratedDistance(
  p1: InkPoint,
  p2: InkPoint,
  aspectRatio: number,
  cal?: PageCalibration
): { rawUnits: number; formatted: string } {
  const du = p2.u - p1.u;
  const dv = (p2.v - p1.v) / aspectRatio;
  const normDist = Math.hypot(du, dv);
  const scaleFactor = cal?.unitsPerNormalizedWidth ?? 100;
  const unit: MeasureUnit = cal?.unit ?? 'ft';
  const val = normDist * scaleFactor;
  if (unit === 'ft') {
    const feet = Math.floor(val);
    const inches = Math.round((val - feet) * 12);
    return { rawUnits: val, formatted: `${feet}' - ${inches}"` };
  }
  return { rawUnits: val, formatted: `${val.toFixed(2)} ${unit}` };
}

export function computeCalibratedPerimeterAndArea(
  pts: InkPoint[],
  aspectRatio: number,
  cal?: PageCalibration
): { perimeterFormatted: string; areaFormatted: string; areaVal: number } {
  if (pts.length < 2) {
    return { perimeterFormatted: '0', areaFormatted: '0', areaVal: 0 };
  }
  const scaleFactor = cal?.unitsPerNormalizedWidth ?? 100;
  const unit: MeasureUnit = cal?.unit ?? 'ft';

  let perim = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    perim += Math.hypot(b.u - a.u, (b.v - a.v) / aspectRatio) * scaleFactor;
  }

  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ax = a.u * scaleFactor;
    const ay = (a.v / aspectRatio) * scaleFactor;
    const bx = b.u * scaleFactor;
    const by = (b.v / aspectRatio) * scaleFactor;
    area2 += ax * by - bx * ay;
  }
  const areaVal = Math.abs(area2) / 2;
  const sqUnit = unit === 'ft' ? 'sq ft' : `sq ${unit}`;
  return {
    perimeterFormatted: `${perim.toFixed(2)} ${unit}`,
    areaFormatted: `${areaVal.toFixed(2)} ${sqUnit}`,
    areaVal,
  };
}

export function computeProtractorAngle(
  a: InkPoint,
  vertex: InkPoint,
  b: InkPoint,
  aspectRatio = 1.414
): number {
  const v1x = a.u - vertex.u;
  const v1y = (a.v - vertex.v) / aspectRatio;
  const v2x = b.u - vertex.u;
  const v2y = (b.v - vertex.v) / aspectRatio;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 === 0 || mag2 === 0) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return Math.round((Math.acos(cos) * 180) / Math.PI * 10) / 10;
}

export function pointsToCatmullRomSvgPath(
  pts: InkPoint[],
  width: number,
  height: number
): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) {
    const x = pts[0].u * width;
    const y = pts[0].v * height;
    return `M ${x} ${y} L ${x + 0.5} ${y + 0.5}`;
  }
  if (pts.length === 2) {
    return `M ${pts[0].u * width} ${pts[0].v * height} L ${pts[1].u * width} ${pts[1].v * height}`;
  }

  let d = `M ${pts[0].u * width} ${pts[0].v * height}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = (p1.u + (p2.u - p0.u) / 6) * width;
    const cp1y = (p1.v + (p2.v - p0.v) / 6) * height;
    const cp2x = (p2.u - (p3.u - p1.u) / 6) * width;
    const cp2y = (p2.v - (p3.v - p1.v) / 6) * height;
    const endX = p2.u * width;
    const endY = p2.v * height;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${endX} ${endY}`;
  }
  return d;
}

export function buildRevisionCloudSvgPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string {
  const left = Math.min(x1, x2);
  const top = Math.min(y1, y2);
  const w = Math.max(24, Math.abs(x2 - x1));
  const h = Math.max(24, Math.abs(y2 - y1));
  const arcSize = 18;
  const cols = Math.max(2, Math.round(w / arcSize));
  const rows = Math.max(2, Math.round(h / arcSize));
  const dx = w / cols;
  const dy = h / rows;

  let d = `M ${left} ${top}`;
  // Top edge
  for (let i = 0; i < cols; i++) {
    const nx = left + (i + 1) * dx;
    d += ` A ${dx * 0.55} ${dx * 0.55} 0 0 1 ${nx} ${top}`;
  }
  // Right edge
  for (let i = 0; i < rows; i++) {
    const ny = top + (i + 1) * dy;
    d += ` A ${dy * 0.55} ${dy * 0.55} 0 0 1 ${left + w} ${ny}`;
  }
  // Bottom edge
  for (let i = 0; i < cols; i++) {
    const nx = left + w - (i + 1) * dx;
    d += ` A ${dx * 0.55} ${dx * 0.55} 0 0 1 ${nx} ${top + h}`;
  }
  // Left edge
  for (let i = 0; i < rows; i++) {
    const ny = top + h - (i + 1) * dy;
    d += ` A ${dy * 0.55} ${dy * 0.55} 0 0 1 ${left} ${ny}`;
  }
  return d + ' Z';
}
