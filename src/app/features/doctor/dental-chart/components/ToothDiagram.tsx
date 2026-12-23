import { findings } from "../constants/dentalChart";
import type { Marks, Position } from "../types/dentalChartType";
import { getPositionLabel, getToothType } from "../utils/dentalChartUtils";

const surfaces: Exclude<Position, "tooth">[] = ["vestibular", "distal", "center", "mesial", "inner"];

interface ToothDiagramProps {
  tooth: number;
  marks?: Marks;
  selected: boolean;
  onSelect: () => void;
}

export default function ToothDiagram({ tooth, marks, selected, onSelect }: ToothDiagramProps) {
  const type = getToothType(tooth);
  const quadrant = Math.floor(tooth / 10);
  const side = [1, 4, 5, 8].includes(quadrant) ? "right" : "left";
  const lower = [3, 4, 7, 8].includes(quadrant);
  const whole = marks?.tooth;
  const summary = Object.entries(marks ?? {}).map(([position, finding]) =>
    `${getPositionLabel(position as Position, tooth)}: ${findings[finding]}`
  ).join(", ");

  return (
    <button
      className="dc-tooth"
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Pieza ${tooth}, ${type.toLowerCase()}${summary ? `, ${summary}` : ""}`}
      data-side={side}
      data-lower={lower}
      data-finding={whole}
      data-shape={type === "Molar" ? "molar" : type === "Canino" ? "canine" : "single"}
    >
      <span className="dc-tooth__number">{tooth}</span>
      <span className="dc-tooth__profile" aria-hidden="true">
        <span className="dc-tooth__root" />
        <span className="dc-tooth__crown" />
      </span>
      <span className="dc-tooth__surfaces" aria-hidden="true">
        {surfaces.map((surface) => (
          <span key={surface} data-surface={surface} data-finding={marks?.[surface]} />
        ))}
      </span>
    </button>
  );
}
