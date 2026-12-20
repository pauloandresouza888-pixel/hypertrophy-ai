/** Sparkline SVG sem dependências — visual premium, 100% inline. */
export default function Sparkline({ values, height = 64, stroke = "var(--accent)" }: { values: number[]; height?: number; stroke?: string }) {
  if (values.length < 2) {
    return <p className="hint">Registre ao menos 2 pesagens para ver a tendência.</p>;
  }
  const w = 100;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 0.1);
  const stepX = w / (values.length - 1);
  const pts = values.map((v, i) => {
    const x = i * stepX;
    const y = height - 6 - ((v - min) / range) * (height - 12);
    return [x, y] as const;
  });
  const line = pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const area = `0,${height} ${line} ${w},${height}`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="spark" preserveAspectRatio="none" role="img" aria-label="Tendência de peso corporal">
      <polygon points={area} fill={stroke} opacity="0.12" />
      <polyline points={line} fill="none" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="1.8" fill={stroke} />
    </svg>
  );
}
