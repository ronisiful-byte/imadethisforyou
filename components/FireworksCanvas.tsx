"use client";

import { memo, useEffect, useRef } from "react";

import { FireworksEngine } from "@/lib/fireworks-engine";
import type { ThemeKey } from "@/lib/types";

interface FireworksCanvasProps {
  themeKey: ThemeKey;
  restartToken?: number;
  mini?: boolean;
  className?: string;
}

function FireworksCanvasImpl({
  themeKey,
  restartToken = 0,
  mini = false,
  className = "",
}: FireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<FireworksEngine | null>(null);
  const themeRef = useRef<ThemeKey>(themeKey);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: FireworksEngine | null = null;
    try {
      engine = new FireworksEngine(canvas, { mini });
      engineRef.current = engine;
      engine.setTheme(themeRef.current);
    } catch (error) {
      console.warn("Fireworks canvas could not start.", error);
    }

    return () => {
      engine?.destroy();
      engineRef.current = null;
    };
  }, [mini]);

  useEffect(() => {
    themeRef.current = themeKey;
    engineRef.current?.setTheme(themeKey);
  }, [themeKey]);

  useEffect(() => {
    if (restartToken > 0) engineRef.current?.restart();
  }, [restartToken]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}

export const FireworksCanvas = memo(FireworksCanvasImpl);
