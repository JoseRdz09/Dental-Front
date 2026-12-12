
import type {
  PrescriptionFieldProps,
} from "../types/prescriptionsTypes";

export default function PrescriptionField({
  label,
  area = false,
  rows = 3,
  ...props
}: PrescriptionFieldProps) {
  return (
    <label className="rx-field">
      <span>{label}</span>

      {area ? (
        <textarea
          value={props.value}
          onChange={props.onChange}
          rows={rows}
          required={props.required}
          readOnly={props.readOnly}
          disabled={props.disabled}
          maxLength={props.maxLength}
        />
      ) : (
        <input
          type={props.type || "text"}
          value={props.value}
          onChange={props.onChange}
          required={props.required}
          readOnly={props.readOnly}
          disabled={props.disabled}
          maxLength={props.maxLength}
          min={props.min}
          max={props.max}
          step={props.step}
        />
      )}
    </label>
  );
}
