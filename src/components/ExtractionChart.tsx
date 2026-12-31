import { BrewMethod, ExtractionMode } from '../types/guild';

interface ExtractionChartProps {
  mode: ExtractionMode;
  brewer: BrewMethod;
  yieldPct: number | null;
  tds: number | undefined;
  ratio: number;
}

export function ExtractionChart({ mode, brewer, yieldPct, tds, ratio }: ExtractionChartProps) {
  const isEspresso = brewer === '에스프레소';

  if (mode === 'ratio' || yieldPct === null || !tds || tds <= 0) {
    const min = isEspresso ? 1.2 : 11;
    const max = isEspresso ? 3.2 : 20;
    const idealMin = isEspresso ? 1.7 : 14.5;
    const idealMax = isEspresso ? 2.3 : 17.0;
    const clamped = Math.max(min, Math.min(max, ratio || min));
    const pct = ((clamped - min) / (max - min)) * 100;
    const idealLeft = ((idealMin - min) / (max - min)) * 100;
    const idealWidth = ((idealMax - idealMin) / (max - min)) * 100;

    return (
      <div className="bg-[#F4F4F2] rounded-lg p-4">
        <div className="flex items-center justify-between text-xs text-[#52525B] mb-3">
          <span className="font-medium text-[#18181B]">비율 전용 모드 (TDS 미측정)</span>
          <span className="font-mono tabular-nums">
            기준 {idealMin} ~ {idealMax}
          </span>
        </div>
        <div className="relative h-7 rounded bg-[#E6E6E3] overflow-hidden">
          <div
            className="absolute inset-y-0 bg-[#2D4A3E]/20 border-x border-[#2D4A3E]/50"
            style={{ left: `${idealLeft}%`, width: `${idealWidth}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#18181B]"
            style={{ left: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#71717A] mt-2">
          <span>1:{min}</span>
          <span className="text-[#2D4A3E] font-medium">표준 구간</span>
          <span>1:{max}</span>
        </div>
      </div>
    );
  }

  // SVG Extraction Control Chart
  const w = 360;
  const h = 230;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const xMin = 14;
  const xMax = 26;
  const yMin = isEspresso ? 6 : 0.9;
  const yMax = isEspresso ? 14 : 1.8;

  const idealX1 = 18;
  const idealX2 = isEspresso ? 22.5 : 22;
  const idealY1 = isEspresso ? 8 : 1.15;
  const idealY2 = isEspresso ? 12 : 1.55;

  const sx = (val: number) => padL + ((Math.max(xMin, Math.min(xMax, val)) - xMin) / (xMax - xMin)) * plotW;
  const sy = (val: number) => padT + plotH - ((Math.max(yMin, Math.min(yMax, val)) - yMin) / (yMax - yMin)) * plotH;

  const dotX = sx(yieldPct);
  const dotY = sy(tds);
  const inIdeal = yieldPct >= idealX1 && yieldPct <= idealX2 && tds >= idealY1 && tds <= idealY2;

  const xTicks = isEspresso ? [14, 18, 22, 26] : [14, 16, 18, 20, 22, 24, 26];
  const yTicks = isEspresso ? [6, 8, 10, 12, 14] : [0.9, 1.15, 1.35, 1.55, 1.8];

  return (
    <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-lg p-3">
      <div className="flex items-center justify-between text-xs text-[#52525B] px-1 mb-1">
        <span className="font-medium text-[#18181B]">
          추출 컨트롤 차트 ({isEspresso ? '에스프레소' : '필터'})
        </span>
        <span className="font-mono tabular-nums">
          EY {yieldPct.toFixed(2)}% · TDS {tds.toFixed(2)}%
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto block"
        role="img"
        aria-label="추출 수율과 농도(TDS) 관계 차트"
      >
        {/* Grid lines */}
        {xTicks.map((tx) => (
          <line
            key={`x-${tx}`}
            x1={sx(tx)}
            y1={padT}
            x2={sx(tx)}
            y2={padT + plotH}
            stroke="#ECECE9"
            strokeWidth="1"
          />
        ))}
        {yTicks.map((ty) => (
          <line
            key={`y-${ty}`}
            x1={padL}
            y1={sy(ty)}
            x2={padL + plotW}
            y2={sy(ty)}
            stroke="#ECECE9"
            strokeWidth="1"
          />
        ))}

        {/* Ideal extraction box */}
        <rect
          x={sx(idealX1)}
          y={sy(idealY2)}
          width={sx(idealX2) - sx(idealX1)}
          height={sy(idealY1) - sy(idealY2)}
          fill="#2D4A3E"
          fillOpacity="0.12"
          stroke="#2D4A3E"
          strokeOpacity="0.55"
          strokeWidth="1.25"
        />
        <text
          x={(sx(idealX1) + sx(idealX2)) / 2}
          y={sy(idealY2) + 14}
          textAnchor="middle"
          fontSize="10"
          fill="#2D4A3E"
          fontWeight="600"
        >
          균형 구간
        </text>

        {/* Quadrant hints */}
        <text x={padL + 6} y={padT + plotH - 8} fontSize="9.5" fill="#71717A">
          저추출
        </text>
        <text x={padL + plotW - 6} y={padT + plotH - 8} fontSize="9.5" fill="#71717A" textAnchor="end">
          과다 추출
        </text>

        {/* Axes */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#D4D4CF" strokeWidth="1" />
        <line
          x1={padL}
          y1={padT + plotH}
          x2={padL + plotW}
          y2={padT + plotH}
          stroke="#D4D4CF"
          strokeWidth="1"
        />

        {/* Tick labels */}
        {xTicks.map((tx) => (
          <text
            key={`xl-${tx}`}
            x={sx(tx)}
            y={padT + plotH + 14}
            fontSize="10"
            fill="#71717A"
            textAnchor="middle"
            fontFamily="IBM Plex Mono, monospace"
          >
            {tx}
          </text>
        ))}
        {yTicks.map((ty) => (
          <text
            key={`yl-${ty}`}
            x={padL - 7}
            y={sy(ty) + 3.5}
            fontSize="10"
            fill="#71717A"
            textAnchor="end"
            fontFamily="IBM Plex Mono, monospace"
          >
            {isEspresso ? ty : ty.toFixed(2)}
          </text>
        ))}

        {/* Axis titles */}
        <text x={padL + plotW / 2} y={h - 4} fontSize="10" fill="#52525B" textAnchor="middle">
          추출 수율 EY (%)
        </text>
        <text
          x={12}
          y={padT + plotH / 2}
          fontSize="10"
          fill="#52525B"
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
        >
          TDS (%)
        </text>

        {/* Crosshair */}
        <line
          x1={dotX}
          y1={padT}
          x2={dotX}
          y2={padT + plotH}
          stroke={inIdeal ? '#2D4A3E' : '#B45309'}
          strokeDasharray="3 3"
          strokeOpacity="0.45"
        />
        <line
          x1={padL}
          y1={dotY}
          x2={padL + plotW}
          y2={dotY}
          stroke={inIdeal ? '#2D4A3E' : '#B45309'}
          strokeDasharray="3 3"
          strokeOpacity="0.45"
        />

        {/* Current recipe dot */}
        <circle
          cx={dotX}
          cy={dotY}
          r="6"
          fill={inIdeal ? '#2D4A3E' : '#B45309'}
          stroke="#FFFFFF"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
