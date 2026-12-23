import type { Position } from "../types/dentalChartType";

export function getToothType(tooth: number) {
  const position = tooth % 10;
  if (position === 1) return "Incisivo central";
  if (position === 2) return "Incisivo lateral";
  if (position === 3) return "Canino";
  if (tooth < 50 && position < 6) return "Premolar";
  return "Molar";
}

export function getPositionLabel(position: Position, tooth: number) {
  const quadrant = Math.floor(tooth / 10);
  const labels = {
    tooth: "Pieza completa",
    vestibular: "Vestibular",
    distal: "Distal",
    center: tooth % 10 <= 3 ? "Incisal" : "Oclusal",
    mesial: "Mesial",
    inner: [1, 2, 5, 6].includes(quadrant) ? "Palatina" : "Lingual",
  };
  return labels[position];
}
