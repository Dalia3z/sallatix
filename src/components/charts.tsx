// Lightweight, dependency-free SVG charts (server-rendered, no client JS).

export interface BarDatum {
  label: string;
  value: number;
}

const BRAND = "#187e66";
const TEXT = "#0e4238";

export function BarChart({ data, color = BRAND }: { data: BarDatum[]; color?: string }) {
  if (data.length === 0) {
    return <p className="text-sm text-brand-900/60">No data yet.</p>;
  }
  const max = Math.max(...data.map((d) => d.value), 1);
  const barWidth = 46;
  const gap = 18;
  const width = data.length * (barWidth + gap);
  const height = 190;
  const chartHeight = height - 46;

  return (
    <div className="overflow-x-auto">
      <svg width={Math.max(width, 260)} height={height} role="img">
        {data.map((d, i) => {
          const h = d.value > 0 ? Math.max((d.value / max) * chartHeight, 4) : 0;
          const x = i * (barWidth + gap);
          const y = chartHeight - h;
          return (
            <g key={i}>
              <rect x={x} y={y} width={barWidth} height={h} rx={6} fill={color} opacity={0.9} />
              <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill={TEXT}>
                {d.value}
              </text>
              <text x={x + barWidth / 2} y={chartHeight + 16} textAnchor="middle" fontSize="10" fill={TEXT}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function LineChart({ data, color = "#279e7e" }: { data: BarDatum[]; color?: string }) {
  if (data.length === 0) {
    return <p className="text-sm text-brand-900/60">No data yet.</p>;
  }
  const max = Math.max(...data.map((d) => d.value), 1);
  const width = 640;
  const height = 200;
  const padX = 34;
  const padY = 22;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

  const points = data.map((d, i) => ({
    x: padX + i * stepX,
    y: padY + innerH - (d.value / max) * innerH,
    label: d.label,
    value: d.value,
  }));

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const areaPath = `${linePath} L${points[points.length - 1]!.x},${padY + innerH} L${points[0]!.x},${padY + innerH} Z`;

  const labelStep = Math.max(1, Math.ceil(points.length / 6));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img">
      <path d={areaPath} fill={color} opacity={0.12} />
      <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} fill={color} />
      ))}
      {points.map((p, i) =>
        i % labelStep === 0 ? (
          <text key={p.label} x={p.x} y={height - 4} textAnchor="middle" fontSize="10" fill={TEXT}>
            {p.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}
