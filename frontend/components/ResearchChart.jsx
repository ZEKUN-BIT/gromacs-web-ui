import { useEffect, useRef } from "react";
import { drawPlot, plotTheme } from "../controllers/plots.js";

function scatter(canvas, points) {
  if (!points.length || !canvas.clientWidth) return;
  const ratio = Math.min(devicePixelRatio || 1, 2),
    width = Math.max(280, canvas.clientWidth),
    height = canvas.clientHeight || 250;
  const fontSize = parseFloat(getComputedStyle(canvas).getPropertyValue("--plot-font-size")) || 10;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  const theme = plotTheme();
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  let xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys);
  if (xmax === xmin) xmax = xmin + 1;
  if (ymax === ymin) ymax = ymin + 1;
  const tickLabel = (value) =>
    value === 0 ? "0" : Math.abs(value) < 0.001 ? value.toExponential(1) : value.toPrecision(3);
  ctx.font = `${fontSize}px "JetBrains Mono", monospace`;
  const yLabelWidth = Math.max(
    ...Array.from(
      { length: 5 },
      (_, tick) => ctx.measureText(tickLabel(ymin + ((ymax - ymin) * tick) / 4)).width,
    ),
  );
  const pad = { left: Math.max(56, Math.ceil(yLabelWidth) + 16), right: 20, top: 16, bottom: fontSize + 24 };
  const chartWidth = width - pad.left - pad.right;
  const px = (x) => pad.left + ((x - xmin) / (xmax - xmin)) * chartWidth;
  const py = (y) => height - pad.bottom - ((y - ymin) / (ymax - ymin)) * (height - pad.top - pad.bottom);
  ctx.fillStyle = theme.text;
  ctx.strokeStyle = theme.grid;
  for (let tick = 0; tick <= 4; tick++) {
    const y = ymin + ((ymax - ymin) * tick) / 4;
    ctx.beginPath();
    ctx.moveTo(pad.left, py(y));
    ctx.lineTo(width - pad.right, py(y));
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(tickLabel(y), pad.left - 10, py(y) + 4);
  }
  const xLabelWidth = Math.max(
    ...Array.from(
      { length: 5 },
      (_, tick) => ctx.measureText(tickLabel(xmin + ((xmax - xmin) * tick) / 4)).width,
    ),
  );
  const xIntervals = Math.max(1, Math.min(4, Math.floor(chartWidth / (xLabelWidth + 24))));
  for (let tick = 0; tick <= xIntervals; tick++) {
    const x = xmin + ((xmax - xmin) * tick) / xIntervals;
    ctx.textAlign = tick === 0 ? "left" : tick === xIntervals ? "right" : "center";
    ctx.fillText(tickLabel(x), px(x), height - 11);
  }
  points.forEach((point, index) => {
    const group = index < points.length * 0.2 ? 0 : index >= points.length * 0.8 ? 2 : 1;
    ctx.fillStyle = [theme.series[0], theme.text, theme.series[1]][group];
    const x = px(point[0]),
      y = py(point[1]);
    ctx.beginPath();
    if (group === 0) ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    else if (group === 1) ctx.rect(x - 2, y - 2, 4, 4);
    else {
      ctx.moveTo(x, y - 3);
      ctx.lineTo(x - 3, y + 3);
      ctx.lineTo(x + 3, y + 3);
      ctx.closePath();
    }
    ctx.fill();
  });
  canvas.dataset.drawn = "true";
}

export default function ResearchChart({ title, data, isScatter = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const draw = () => {
      if (canvas.getClientRects().length) (isScatter ? scatter : drawPlot)(canvas, data);
    };
    const observer = new ResizeObserver(draw);
    const theme = matchMedia("(prefers-color-scheme: dark)");
    observer.observe(canvas);
    theme.addEventListener("change", draw);
    return () => {
      observer.disconnect();
      theme.removeEventListener("change", draw);
    };
  }, [data, isScatter]);
  return (
    <figure className="research-chart">
      <figcaption>{title}</figcaption>
      <canvas ref={ref} role="img" aria-label={title} />
      <output className="plot-readout" />
    </figure>
  );
}
