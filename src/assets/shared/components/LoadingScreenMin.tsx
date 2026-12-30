
import { useEffect, useRef } from "react";
import lottie from "lottie-web";

import loadingAnimation from "../../animations/lottieflow-loading.json";

import "./css/LoadingScreenMin.css";

interface Props {
  variant?: "screen" | "section";
  label?: string;
}

export default function LoadingScreenMin({
  variant = "screen",
  label = "Cargando...",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const animation = lottie.loadAnimation({
      container,
      renderer: "svg",
      loop: true,
      autoplay: true,
      animationData: loadingAnimation,
    });

    return () => animation.destroy();
  }, []);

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
