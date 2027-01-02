
import { useLoadingAnimation } from "./useLoadingAnimation";

import "./css/LoadingScreen.css";

interface Props {
  variant?: "screen" | "section" | "overlay";
  label?: string;
}

export default function LoadingScreen({
  variant = "screen",
  label = "Cargando...",
}: Props) {
  const containerRef = useLoadingAnimation();

  return (
    <div
      className={variant === "screen" ? "loading-screen" : `loading-screen loading-screen--${variant}`}
    >
      <div
        ref={containerRef}
        className="loading-screen__animation"
        aria-hidden="true"
      />

      <p className="loading-screen__text" role="status">
        {label}
      </p>
    </div>
  );
}
