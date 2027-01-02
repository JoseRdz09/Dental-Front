import type { ReactNode } from "react";

interface Props {
  number: string;
  title: string;
  description: string;
  children?: ReactNode;
}

export default function SectionHeading({
  number,
  title,
  description,
  children,
}: Props) {
  return (
    <div className="appt-section__heading">
      <span className="appt-section__number">{number}</span>
      <div>
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
