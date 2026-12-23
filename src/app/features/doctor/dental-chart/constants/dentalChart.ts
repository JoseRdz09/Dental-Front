import type { Finding, Position } from "../types/dentalChartType";

export const arches = {
  permanent: {
    upper: [[18, 17, 16, 15, 14, 13, 12, 11], [21, 22, 23, 24, 25, 26, 27, 28]],
    lower: [[48, 47, 46, 45, 44, 43, 42, 41], [31, 32, 33, 34, 35, 36, 37, 38]],
  },
  primary: {
    upper: [[55, 54, 53, 52, 51], [61, 62, 63, 64, 65]],
    lower: [[85, 84, 83, 82, 81], [71, 72, 73, 74, 75]],
  },
} as const;

export const positions: Position[] = ["tooth", "vestibular", "distal", "center", "mesial", "inner"];

export const findings = {
  caries: "Caries",
  restoration: "Restauración",
  sealant: "Sellador",
  crown: "Corona",
  endodontics: "Endodoncia",
  implant: "Implante",
  missing: "Ausente",
} as const;

export const surfaceFindings = ["caries", "restoration", "sealant"] satisfies Finding[];
export const wholeFindings = ["crown", "endodontics", "implant", "missing"] satisfies Finding[];
export const dentitions = [
  { id: "permanent", label: "Permanente", firstTooth: 11 },
  { id: "primary", label: "Temporal", firstTooth: 51 },
] as const;
