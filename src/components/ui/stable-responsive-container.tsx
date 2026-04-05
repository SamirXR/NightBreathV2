"use client";

import { useEffect, useRef, useState } from "react";
import { ResponsiveContainer } from "recharts";

interface StableResponsiveContainerProps {
  children: React.ReactElement;
  fallback?: React.ReactNode;
}

export function StableResponsiveContainer({
  children,
  fallback,
}: StableResponsiveContainerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [hasSize, setHasSize] = useState(false);

  useEffect(() => {
    const element = hostRef.current;

    if (!element) {
      return;
    }

    const updateSizeState = () => {
      const rect = element.getBoundingClientRect();
      setHasSize(rect.width > 0 && rect.height > 0);
    };

    updateSizeState();

    const observer = new ResizeObserver(() => {
      updateSizeState();
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={hostRef} className="h-full w-full min-h-0 min-w-0">
      {hasSize ? (
        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} debounce={120}>
          {children}
        </ResponsiveContainer>
      ) : (
        fallback ?? <div className="grid h-full place-items-center text-sm text-slate-500">Loading chart...</div>
      )}
    </div>
  );
}
