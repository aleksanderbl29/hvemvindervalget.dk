"use client";

import createPlotlyComponent from "react-plotly.js/factory";
import Plotly from "plotly.js-basic-dist";
import type { Config, Data, Layout } from "plotly.js";

const Plot = createPlotlyComponent(Plotly);

export type PlotlySpec = {
  data: unknown[];
  layout?: Record<string, unknown>;
  config?: Record<string, unknown>;
};

export type PlotlyFigureProps = {
  spec: PlotlySpec;
  ariaLabel?: string;
};

export function PlotlyFigure({ spec, ariaLabel }: PlotlyFigureProps) {
  const layout = (spec.layout ?? {}) as Partial<Layout>;

  return (
    <Plot
      data={spec.data as Data[]}
      layout={{
        ...layout,
        autosize: true,
        margin: { t: 48, r: 32, b: 48, l: 48, ...layout.margin },
        font: { family: "Montserrat, sans-serif", ...layout.font },
        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",
      }}
      config={{ displaylogo: false, responsive: true, ...(spec.config as Partial<Config>) }}
      useResizeHandler
      style={{ width: "100%", height: "100%" }}
      className="h-[360px] w-full md:h-[540px] lg:h-[640px]"
      aria-label={ariaLabel}
    />
  );
}
