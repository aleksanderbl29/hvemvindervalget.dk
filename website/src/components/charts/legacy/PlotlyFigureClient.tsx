"use client";

import dynamic from "next/dynamic";

// Plotly uses browser-only APIs, so the figure is loaded on the client only.
export const PlotlyFigureClient = dynamic(
  () => import("./PlotlyFigure").then((mod) => mod.PlotlyFigure),
  { ssr: false },
);
