import React from 'react';
import {
  CIRCLE_OF_FIFTHS_KEYS,
  getKeyNeighborhood,
  type CircleKeyEntry,
} from '../../utils/circleOfFifths.ts';

export interface CircleOfFifthsVisualizerProps {
  selectedPosition: number;
  tonality: 'major' | 'minor';
  onSelectPosition: (position: number, tonality?: 'major' | 'minor') => void;
  showRomanOverlay?: boolean;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function createAnnularWedgePath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, endAngle);
  const p3 = polarToCartesian(cx, cy, innerR, endAngle);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);

  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function formatSignatureBadge(entry: CircleKeyEntry): string {
  if (entry.accidentalCount === 0) return '0';
  if (entry.accidentalCount === 6) return '6#/b';
  if (entry.accidentalCount > 0) return `${entry.accidentalCount}#`;
  return `${Math.abs(entry.accidentalCount)}b`;
}

export const CircleOfFifthsVisualizer: React.FC<CircleOfFifthsVisualizerProps> = ({
  selectedPosition,
  tonality,
  onSelectPosition,
  showRomanOverlay = true,
}) => {
  const cx = 230;
  const cy = 230;
  const neighborhood = getKeyNeighborhood(selectedPosition);
  const activeEntry = neighborhood.center;

  const isCcw = (pos: number) => pos === neighborhood.subdominant.position;
  const isCw = (pos: number) => pos === neighborhood.dominant.position;

  return (
    <div className="w-full flex flex-col items-center bg-stone-950/90 border border-stone-800 rounded-3xl p-4 sm:p-5 shadow-2xl select-none">
      {/* Top Wheel Legend */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-stone-800/80 text-xs font-mono text-stone-400">
        <div className="flex items-center gap-3">
          <span className="text-stone-200 font-bold">Circle of Fifths</span>
          <span className="text-stone-500">·</span>
          <span>Clockwise +5th (#) · CCW +4th (b)</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" /> Tonic
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80 inline-block" /> IV / V Neighbors
          </span>
        </div>
      </div>

      {/* Radial SVG Circle of Fifths */}
      <div className="w-full max-w-[440px] aspect-square flex items-center justify-center">
        <svg viewBox="0 0 460 460" className="w-full h-full drop-shadow-xl">
          {/* Outer Key Signature Ring Background */}
          <circle cx={cx} cy={cy} r={220} fill="#0c0a09" stroke="#292524" strokeWidth={1.5} />

          {/* 12 Radial Keys */}
          {CIRCLE_OF_FIFTHS_KEYS.map((entry) => {
            const centerAngle = entry.position * 30;
            const startAngle = centerAngle - 14.5;
            const endAngle = centerAngle + 14.5;

            const isCenter = entry.position === selectedPosition;
            const isSubdom = isCcw(entry.position);
            const isDom = isCw(entry.position);

            const majorPath = createAnnularWedgePath(cx, cy, 146, 214, startAngle, endAngle);
            const minorPath = createAnnularWedgePath(cx, cy, 86, 143, startAngle, endAngle);

            const majorPos = polarToCartesian(cx, cy, 184, centerAngle);
            const sigPos = polarToCartesian(cx, cy, 160, centerAngle);
            const minorPos = polarToCartesian(cx, cy, 114, centerAngle);
            const romanPos = polarToCartesian(cx, cy, 203, centerAngle);

            let majorFill = '#1c1917';
            let majorStroke = '#44403c';
            let majorText = '#f5f5f4';

            if (isCenter && tonality === 'major') {
              majorFill = '#06b6d4';
              majorStroke = '#67e8f9';
              majorText = '#042f2e';
            } else if (isCenter) {
              majorFill = '#164e63';
              majorStroke = '#22d3ee';
              majorText = '#ecfeff';
            } else if (isSubdom || isDom) {
              majorFill = '#451a03';
              majorStroke = '#f59e0b';
              majorText = '#fde68a';
            }

            let minorFill = '#141210';
            let minorStroke = '#292524';
            let minorText = '#a8a29e';

            if (isCenter && tonality === 'minor') {
              minorFill = '#10b981';
              minorStroke = '#6ee7b7';
              minorText = '#022c22';
            } else if (isCenter) {
              minorFill = '#064e3b';
              minorStroke = '#34d399';
              minorText = '#d1fae5';
            } else if (isSubdom || isDom) {
              minorFill = '#292524';
              minorStroke = '#d97706';
              minorText = '#fcd34d';
            }

            const romanMajor =
              isCenter
                ? tonality === 'major'
                  ? 'I'
                  : 'III'
                : isSubdom
                ? tonality === 'major'
                  ? 'IV'
                  : 'VI'
                : isDom
                ? tonality === 'major'
                  ? 'V'
                  : 'VII'
                : '';

            const romanMinor =
              isCenter
                ? tonality === 'major'
                  ? 'vi'
                  : 'i'
                : isSubdom
                ? tonality === 'major'
                  ? 'ii'
                  : 'iv'
                : isDom
                ? tonality === 'major'
                  ? 'iii'
                  : 'v'
                : '';

            return (
              <g key={`cof-wedge-${entry.position}`}>
                {/* Outer Major Key Wedge */}
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${entry.majorLabel} Major (${entry.signatureLabel})`}
                  className="cursor-pointer transition-opacity hover:opacity-90 focus:outline-none"
                  onClick={() => onSelectPosition(entry.position, 'major')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPosition(entry.position, 'major');
                    }
                  }}
                >
                  <path
                    d={majorPath}
                    fill={majorFill}
                    stroke={majorStroke}
                    strokeWidth={isCenter ? 2.5 : isSubdom || isDom ? 1.8 : 1}
                  />
                  <text
                    x={majorPos.x}
                    y={majorPos.y + 4}
                    textAnchor="middle"
                    fill={majorText}
                    fontSize={entry.majorLabel.length > 2 ? 12 : 16}
                    fontWeight="900"
                    fontFamily="system-ui, sans-serif"
                  >
                    {entry.majorLabel}
                  </text>
                  <text
                    x={sigPos.x}
                    y={sigPos.y + 3}
                    textAnchor="middle"
                    fill={isCenter && tonality === 'major' ? '#083344' : '#a8a29e'}
                    fontSize={9.5}
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {formatSignatureBadge(entry)}
                  </text>
                  {showRomanOverlay && romanMajor && (
                    <text
                      x={romanPos.x}
                      y={romanPos.y + 3}
                      textAnchor="middle"
                      fill={isCenter ? '#083344' : '#fbbf24'}
                      fontSize={9}
                      fontWeight="900"
                      fontFamily="monospace"
                    >
                      {romanMajor}
                    </text>
                  )}
                </g>

                {/* Inner Relative Minor Wedge */}
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${entry.minorLabel} key (relative minor of ${entry.majorLabel})`}
                  className="cursor-pointer transition-opacity hover:opacity-90 focus:outline-none"
                  onClick={() => onSelectPosition(entry.position, 'minor')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPosition(entry.position, 'minor');
                    }
                  }}
                >
                  <path
                    d={minorPath}
                    fill={minorFill}
                    stroke={minorStroke}
                    strokeWidth={isCenter ? 2.2 : isSubdom || isDom ? 1.5 : 1}
                  />
                  <text
                    x={minorPos.x}
                    y={minorPos.y + (showRomanOverlay && romanMinor ? 1 : 4)}
                    textAnchor="middle"
                    fill={minorText}
                    fontSize={entry.minorLabel.length > 4 ? 9 : 11.5}
                    fontWeight="800"
                    fontFamily="system-ui, sans-serif"
                  >
                    {entry.minorLabel}
                  </text>
                  {showRomanOverlay && romanMinor && (
                    <text
                      x={minorPos.x}
                      y={minorPos.y + 12}
                      textAnchor="middle"
                      fill={isCenter && tonality === 'minor' ? '#022c22' : '#fbbf24'}
                      fontSize={8.5}
                      fontWeight="800"
                      fontFamily="monospace"
                    >
                      {romanMinor}
                    </text>
                  )}
                </g>
              </g>
            );
          })}

          {/* Center Hub Display */}
          <circle
            cx={cx}
            cy={cy}
            r={80}
            fill="#11100f"
            stroke={tonality === 'major' ? '#06b6d4' : '#10b981'}
            strokeWidth={2.5}
          />
          <text
            x={cx}
            y={cy - 22}
            textAnchor="middle"
            fill="#a8a29e"
            fontSize={10}
            fontWeight="700"
            fontFamily="monospace"
          >
            {tonality === 'major' ? 'MAJOR KEY' : 'MINOR KEY'}
          </text>
          <text
            x={cx}
            y={cy + 8}
            textAnchor="middle"
            fill="#ffffff"
            fontSize={activeEntry.majorLabel.length > 3 && tonality === 'major' ? 22 : 28}
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            {tonality === 'major' ? activeEntry.majorLabel : activeEntry.minorLabel}
          </text>
          <text
            x={cx}
            y={cy + 28}
            textAnchor="middle"
            fill={tonality === 'major' ? '#67e8f9' : '#6ee7b7'}
            fontSize={10.5}
            fontWeight="700"
            fontFamily="monospace"
          >
            Rel: {tonality === 'major' ? activeEntry.minorLabel : activeEntry.majorLabel}
          </text>
          <text
            x={cx}
            y={cy + 46}
            textAnchor="middle"
            fill="#a8a29e"
            fontSize={9.5}
            fontFamily="monospace"
          >
            {activeEntry.accidentalCount === 0
              ? 'No # / b'
              : activeEntry.accidentalCount === 6
              ? '6# / 6b'
              : activeEntry.accidentalCount > 0
              ? `${activeEntry.accidentalCount} Sharp${activeEntry.accidentalCount > 1 ? 's' : ''}`
              : `${Math.abs(activeEntry.accidentalCount)} Flat${Math.abs(activeEntry.accidentalCount) > 1 ? 's' : ''}`}
          </text>
        </svg>
      </div>
    </div>
  );
};
