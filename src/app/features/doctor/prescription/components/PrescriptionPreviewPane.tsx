import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

export default function PrescriptionPreviewPane({ children }: { children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const frame = viewport.current;
    const content = page.current;
    if (!frame || !content) return;
    const resize = () => {
      if (!frame.clientWidth || !frame.clientHeight || !content.offsetHeight) return;
      frame.style.setProperty("--rx-preview-height", `${frame.clientHeight}px`);
      setScale(Math.min(frame.clientWidth / content.offsetWidth, frame.clientHeight / content.offsetHeight, 1));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    observer.observe(content);
    resize();
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={viewport} className="rx-print" aria-label="Vista previa de la receta">
      <div ref={page} className="rx-preview-page" style={{ transform: `translateX(-50%) scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
