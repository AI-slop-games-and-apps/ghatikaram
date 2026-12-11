import { getAnalogHandAngles } from '../utils/timeFormat';

interface AnalogClockProps {
  now: Date;
  showSeconds: boolean;
}

const HOUR_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
const MINUTE_TICKS = Array.from({ length: 60 }, (_, i) => i).filter((i) => i % 5 !== 0);
const NUMERALS = [
  { label: '12', x: 140, y: 54 },
  { label: '3', x: 226, y: 145 },
  { label: '6', x: 140, y: 235 },
  { label: '9', x: 54, y: 145 },
];

export function AnalogClock({ now, showSeconds }: AnalogClockProps) {
  const { hourDeg, minuteDeg, secondDeg } = getAnalogHandAngles(now);

  return (
    <div
      data-testid="analog-clock"
      className="relative flex items-center justify-center"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 280 280"
        className="h-56 w-56 sm:h-64 sm:w-64 lg:h-72 lg:w-72"
        role="img"
        aria-label="Analog clock dial"
      >
        {/* Outer bezel & dial surface */}
        <circle
          cx="140"
          cy="140"
          r="134"
          fill="var(--m3-surface-container-lowest)"
          stroke="var(--m3-outline-variant)"
          strokeWidth="2"
        />
        <circle
          cx="140"
          cy="140"
          r="124"
          fill="none"
          stroke="var(--m3-surface-container-highest)"
          strokeWidth="1"
        />

        {/* Minute ticks */}
        {MINUTE_TICKS.map((m) => (
          <line
            key={m}
            x1="140"
            y1="20"
            x2="140"
            y2="25"
            stroke="var(--m3-outline-variant)"
            strokeWidth="1.25"
            strokeLinecap="round"
            transform={`rotate(${m * 6} 140 140)`}
          />
        ))}

        {/* Hour ticks */}
        {HOUR_TICKS.map((deg) => {
          const isCardinal = deg % 90 === 0;
          return (
            <line
              key={deg}
              x1="140"
              y1="18"
              x2="140"
              y2={isCardinal ? '31' : '27'}
              stroke={isCardinal ? 'var(--m3-primary)' : 'var(--m3-on-surface-variant)'}
              strokeWidth={isCardinal ? '3.2' : '2'}
              strokeLinecap="round"
              transform={`rotate(${deg} 140 140)`}
            />
          );
        })}

        {/* Cardinal numerals */}
        {NUMERALS.map((n) => (
          <text
            key={n.label}
            x={n.x}
            y={n.y}
            textAnchor="middle"
            fill="var(--m3-on-surface-variant)"
            fontSize="13"
            fontWeight="600"
            className="font-mono-tabular"
          >
            {n.label}
          </text>
        ))}

        {/* Hour hand */}
        <line
          x1="140"
          y1="148"
          x2="140"
          y2="78"
          stroke="var(--m3-on-surface)"
          strokeWidth="6"
          strokeLinecap="round"
          transform={`rotate(${hourDeg} 140 140)`}
        />

        {/* Minute hand */}
        <line
          x1="140"
          y1="152"
          x2="140"
          y2="46"
          stroke="var(--m3-primary)"
          strokeWidth="4"
          strokeLinecap="round"
          transform={`rotate(${minuteDeg} 140 140)`}
        />

        {/* Second hand */}
        {showSeconds && (
          <g transform={`rotate(${secondDeg} 140 140)`}>
            <line
              x1="140"
              y1="164"
              x2="140"
              y2="34"
              stroke="var(--m3-dial-second)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="140" cy="158" r="3" fill="var(--m3-dial-second)" />
          </g>
        )}

        {/* Center pinion */}
        <circle cx="140" cy="140" r="6" fill="var(--m3-primary)" />
        <circle cx="140" cy="140" r="2.2" fill="var(--m3-surface-container-lowest)" />
      </svg>
    </div>
  );
}
