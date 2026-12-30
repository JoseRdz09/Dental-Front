
import { useEffect, useRef } from "react";
import lottie from "lottie-web";

import loadingAnimation from "../../../assets/animations/lottieflow-loading.json";

import "./css/LoadingScreen.css";

interface Props {
  variant?: "screen" | "section" | "overlay";
  label?: string;
}

export default function LoadingScreen({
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
