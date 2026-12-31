import { CuppingEntry } from '../types/guild';

interface CuppingRadarChartProps {
  entries: CuppingEntry[];
}

const AXES: { key: keyof CuppingEntry['scores']; label: string }[] = [
  { key: 'fragranceAroma', label: '향·아로마' },
  { key: 'flavor', label: '풍미' },
  { key: 'aftertaste', label: '후미' },
  { key: 'acidity', label: '산미' },
  { key: 'body', label: '바디' },
  { key: 'balance', label: '밸런스' },
  { key: 'overall', label: '종합' },
];

const SERIES_COLORS = ['#2D4A3E', '#B45309', '#52525B', '#7C2D12', '#1D4ED8'];

export function CuppingRadarChart({ entries }: CuppingRadarChartProps) {
  if (entries.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-[#F4F4F2] rounded-lg text-sm text-[#71717A]">
        첫 번째 커핑 점수를 기록하면 팀 비교 차트가 표시됩니다.
      </div>
    );
  }

  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 108;
  const minScore = 6.5;
  const maxScore = 9.5;
  const rings = [7.0, 7.5, 8.0, 8.5, 9.0, 9.5];

  const getPoint = (axisIdx: number, score: number) => {
    const angle = (Math.PI * 2 * axisIdx) / AXES.length - Math.PI / 2;
    const norm = Math.max(0.08, Math.min(1, (score - minScore) / (maxScore - minScore)));
    const r = norm * maxR;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const toPolygon = (values: number[]) =>
    values
      .map((val, i) => {
        const pt = getPoint(i, val);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[320px] h-auto" role="img" aria-label="커핑 항목별 팀원 점수 비교 레이더 차트">
        {/* Background concentric polygons */}
        {rings.map((ring) => (
          <polygon
            key={ring}
            points={AXES.map((_, i) => {
              const p = getPoint(i, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="#E6E6E3"
            strokeWidth="1"
          />
        ))}

        {/* Radial spokes & labels */}
        {AXES.map((axis, i) => {
          const outer = getPoint(i, maxScore);
          const angle = (Math.PI * 2 * i) / AXES.length - Math.PI / 2;
          const lx = cx + Math.cos(angle) * (maxR + 24);
          const ly = cy + Math.sin(angle) * (maxR + 22);
          return (
            <g key={axis.key}>
              <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#E6E6E3" strokeWidth="1" />
              <text
                x={lx}
                y={ly + 4}
                textAnchor="middle"
                fontSize="11"
                fill="#52525B"
                fontWeight="500"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        {/* Scale numbers along top spoke */}
        {[7.5, 8.5, 9.5].map((val) => {
          const p = getPoint(0, val);
          return (
            <text
              key={val}
              x={p.x + 6}
              y={p.y + 3}
              fontSize="9"
              fill="#71717A"
              fontFamily="IBM Plex Mono, monospace"
            >
              {val.toFixed(1)}
            </text>
          );
        })}

        {/* Evaluator polygons */}
        {entries.map((entry, idx) => {
          const color = entry.isMine ? '#2D4A3E' : SERIES_COLORS[(idx + 1) % SERIES_COLORS.length];
          const vals = AXES.map((a) => entry.scores[a.key]);
          return (
            <g key={entry.id}>
              <polygon
                points={toPolygon(vals)}
                fill={color}
                fillOpacity={entry.isMine ? 0.22 : 0.08}
                stroke={color}
                strokeWidth={entry.isMine ? 2.2 : 1.5}
              />
              {vals.map((val, aIdx) => {
                const pt = getPoint(aIdx, val);
                return <circle key={aIdx} cx={pt.x} cy={pt.y} r={entry.isMine ? 3 : 2.2} fill={color} />;
              })}
            </g>
          );
        })}
      </svg>

      {/* Clean legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-2 text-xs text-[#52525B]">
        {entries.map((entry, idx) => {
          const color = entry.isMine ? '#2D4A3E' : SERIES_COLORS[(idx + 1) % SERIES_COLORS.length];
          return (
            <div key={entry.id} className="flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-0.5 rounded-full"
                style={{ backgroundColor: color, height: entry.isMine ? 3 : 2 }}
              />
              <span className={entry.isMine ? 'font-semibold text-[#18181B]' : ''}>
                {entry.evaluatorName}
                {entry.isMine ? ' (나)' : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
