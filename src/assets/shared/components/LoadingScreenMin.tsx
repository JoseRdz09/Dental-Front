
import { useLoadingAnimation } from "./useLoadingAnimation";

import "./css/LoadingScreenMin.css";

interface Props {
  variant?: "screen" | "section";
  label?: string;
}

export default function LoadingScreenMin({
  variant = "screen",
  label = "Cargando...",
}: Props) {
  const containerRef = useLoadingAnimation();

  return (
    <div
      className={`loading-screen-min ${
        variant === "section" ? "loading-screen-min--section" : ""
      }`}
    >
      <div
        ref={containerRef}
        className="loading-screen-min__animation"
        aria-hidden="true"
      />

      <p className="loading-screen-min__text" role="status">
        {label}
      </p>
    </div>
  );
}
