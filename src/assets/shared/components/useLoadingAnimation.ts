import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import loadingAnimation from "../../animations/lottieflow-loading.json";

export function useLoadingAnimation() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    let animation: AnimationItem | undefined;

    void import("lottie-web").then(({ default: lottie }) => {
      const container = containerRef.current;
      if (disposed || !container) return;
      animation = lottie.loadAnimation({
        container,
        renderer: "svg",
        loop: true,
        autoplay: true,
        animationData: loadingAnimation,
      });
    }).catch(() => {
      // The status label remains visible if the optional animation cannot load.
    });

    return () => {
      disposed = true;
      animation?.destroy();
    };
  }, []);

  return containerRef;
}
