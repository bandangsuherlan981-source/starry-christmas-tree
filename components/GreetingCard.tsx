import React, { useMemo, useState } from 'react';
import { CardData } from '../types';
import { PencilIcon, StarIcon } from './Icons';

interface GreetingCardProps {
  card: CardData;
  onChange: (next: CardData) => void;
  onConfirm: () => void;
  opening: boolean;
  year: number;
  isSharedView?: boolean;
}

const CardTreeArt: React.FC = () => {
  const { ribbons, dots, ornaments, sparkles, starPoints } = useMemo(() => {
    const ribbonPaths: string[] = [];
    const dotList: Array<{ x: number; y: number; r: number; o: number }> = [];
    const ornamentList: Array<{ x: number; y: number; r: number; o: number }> = [];
    const ribbonCount = 3;
    const steps = 66;

    for (let ribbon = 0; ribbon < ribbonCount; ribbon++) {
      const points: Array<{ x: number; y: number; depth: number; r: number; o: number }> = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const angle = t * Math.PI * 2 * 3.6 + (ribbon * Math.PI * 2) / ribbonCount;
        const y = 108 + t * 220;
        const layer = (t * 5) % 1;
        const tier = 0.86 + 0.14 * Math.pow(1 - layer, 0.8);
        const radius = 5 + 82 * t * tier;
        const x = 150 + Math.cos(angle) * radius;
        const depth = (Math.sin(angle) + 1) / 2;
        points.push({
          x,
          y,
          depth,
          r: 0.75 + depth * 1.05,
          o: 0.2 + depth * 0.58,
        });
      }

      ribbonPaths.push(
        points.map((p, index) => `${index === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      );

      points.forEach((p, index) => {
        if (index % 2 === 0) {
          dotList.push({ x: p.x, y: p.y, r: p.r, o: p.o });
        }
        if (index % 13 === 6 && p.depth > 0.42) {
          ornamentList.push({ x: p.x, y: p.y, r: 2.1 + p.depth * 1.7, o: 0.55 + p.depth * 0.42 });
        }
      });
    }

    const starPts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const radius = i % 2 === 0 ? 17 : 7.2;
      starPts.push(`${(150 + Math.cos(angle) * radius).toFixed(2)},${(86 + Math.sin(angle) * radius).toFixed(2)}`);
    }

    return {
      ribbons: ribbonPaths,
      dots: dotList,
      ornaments: ornamentList,
      sparkles: [
        { x: 64, y: 102, s: 1 },
        { x: 236, y: 124, s: 0.8 },
        { x: 78, y: 232, s: 0.72 },
        { x: 228, y: 274, s: 0.9 },
        { x: 42, y: 196, s: 0.62 },
        { x: 260, y: 68, s: 0.7 },
        { x: 112, y: 64, s: 0.6 },
      ],
      starPoints: starPts.join(' '),
    };
  }, []);

  return (
    <svg className="card-tree-art" viewBox="0 0 300 380" role="img" aria-label="由星光丝带构成的圣诞树">
      <defs>
        <linearGradient id="card-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent-soft)" />
          <stop offset="0.52" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-strong)" />
        </linearGradient>
        <radialGradient id="card-star-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--accent-soft)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Arch frame */}
      <path className="card-art-arch" d="M38 356 V154 A112 112 0 0 1 262 154 V356" />
      <path className="card-art-arch card-art-arch--inner" d="M52 346 V156 A98 98 0 0 1 248 156 V346" />

      {/* Distant stars */}
      <g className="card-art-sky">
        <circle cx="72" cy="72" r="1" />
        <circle cx="220" cy="56" r="1.2" />
        <circle cx="248" cy="190" r="0.9" />
        <circle cx="56" cy="246" r="0.9" />
        <circle cx="196" cy="84" r="0.8" />
        <circle cx="88" cy="152" r="0.8" />
        <circle cx="212" cy="318" r="0.8" />
      </g>

      {/* Star halo */}
      <circle cx="150" cy="86" r="42" fill="url(#card-star-glow)" />

      {/* Luminous spiral ribbons */}
      <g>
        {ribbons.map((d, index) => (
          <path
            key={index}
            d={d}
            fill="none"
            stroke="url(#card-gold)"
            strokeWidth={index === 0 ? 1 : 0.7}
            strokeOpacity={index === 0 ? 0.52 : 0.32}
            strokeLinecap="round"
          />
        ))}
      </g>

      {/* Stardust points */}
      <g>
        {dots.map((dot, index) => (
          <circle key={index} cx={dot.x} cy={dot.y} r={dot.r} fill="url(#card-gold)" fillOpacity={dot.o} />
        ))}
      </g>

      {/* Ornaments */}
      <g>
        {ornaments.map((ornament, index) => (
          <g key={index} opacity={ornament.o}>
            <circle cx={ornament.x} cy={ornament.y} r={ornament.r + 3.2} fill="none" stroke="var(--accent)" strokeWidth="0.6" opacity="0.5" />
            <circle cx={ornament.x} cy={ornament.y} r={ornament.r} fill="var(--accent-soft)" />
          </g>
        ))}
      </g>

      {/* Trunk & pedestal */}
      <path d="M146 328 h8 l3 13 h-14 z" fill="none" stroke="url(#card-gold)" strokeWidth="1.1" strokeOpacity="0.7" />
      <ellipse cx="150" cy="345" rx="60" ry="6.5" fill="none" stroke="url(#card-gold)" strokeWidth="1.1" strokeOpacity="0.42" />
      <ellipse cx="150" cy="345" rx="34" ry="3.2" fill="none" stroke="url(#card-gold)" strokeWidth="0.7" strokeOpacity="0.3" />

      {/* Guiding star */}
      <g className="card-art-star-group">
        <polygon points={starPoints} fill="url(#card-gold)" />
        <g stroke="var(--accent-soft)" strokeWidth="0.9" strokeLinecap="round" opacity="0.7">
          <line x1="150" y1="56" x2="150" y2="45" />
          <line x1="150" y1="116" x2="150" y2="124" />
          <line x1="120" y1="86" x2="110" y2="86" />
          <line x1="180" y1="86" x2="190" y2="86" />
          <line x1="128" y1="64" x2="121" y2="57" />
          <line x1="172" y1="64" x2="179" y2="57" />
          <line x1="128" y1="108" x2="121" y2="115" />
          <line x1="172" y1="108" x2="179" y2="115" />
        </g>
      </g>

      {/* Twinkling sparkles */}
      <g fill="var(--accent-soft)">
        {sparkles.map((spark, index) => {
          const s = spark.s;
          return (
            <path
              key={index}
              d={`M${spark.x} ${spark.y - 5 * s} L${spark.x + 1.2 * s} ${spark.y - 1.2 * s} L${spark.x + 5 * s} ${spark.y} L${spark.x + 1.2 * s} ${spark.y + 1.2 * s} L${spark.x} ${spark.y + 5 * s} L${spark.x - 1.2 * s} ${spark.y + 1.2 * s} L${spark.x - 5 * s} ${spark.y} L${spark.x - 1.2 * s} ${spark.y - 1.2 * s} Z`}
              opacity={0.55 + (index % 3) * 0.15}
            />
          );
        })}
      </g>
    </svg>
  );
};

export const GreetingCard: React.FC<GreetingCardProps> = ({ card, onChange, onConfirm, opening, year, isSharedView }) => {
  const [editing, setEditing] = useState(false);

  return (
    <div className={`card-gate ${opening ? 'is-opening' : ''}`} role="dialog" aria-modal="true" aria-label="圣诞贺卡" aria-busy={opening}>
      <div className="card-gate__aurora" aria-hidden="true" />
      <div className="card-gate__stars" aria-hidden="true">
        {Array.from({ length: 22 }).map((_, index) => (
          <span key={index} style={{ left: `${(index * 37 + 11) % 100}%`, top: `${(index * 53 + 7) % 100}%`, animationDelay: `${(index % 7) * 0.6}s`, animationDuration: `${4 + (index % 5)}s` }} />
        ))}
      </div>

      <div className="card-shell">
        <article className="card-sheet">
          <span className="card-corner card-corner--tl" aria-hidden="true" />
          <span className="card-corner card-corner--tr" aria-hidden="true" />
          <span className="card-corner card-corner--bl" aria-hidden="true" />
          <span className="card-corner card-corner--br" aria-hidden="true" />

          <div className="card-visual">
            <p className="card-visual__top">NO. {year} · LIMITED WISH</p>
            <CardTreeArt />
            <p className="card-visual__caption">A STAR WAS BORN ON A SILENT NIGHT</p>
          </div>

          <div className="card-content">
            <button
              type="button"
              className={`card-edit ${editing ? 'is-active' : ''}`}
              onClick={() => setEditing((value) => !value)}
              aria-pressed={editing}
            >
              <PencilIcon />
              {editing ? '完成定制' : '定制祝福'}
            </button>

            <p className="card-eyebrow">
              <span />
              {isSharedView ? 'A GIFT FOR YOU' : 'CHRISTMAS GREETING'}
              <span />
            </p>

            <h1 className="card-title">圣诞快乐</h1>
            <p className="card-subtitle">Merry Christmas &amp; Happy New Year</p>

            <div className="card-recipient">
              <label className="card-recipient__label" htmlFor="card-recipient">
                致
              </label>
              <input
                id="card-recipient"
                className="card-recipient__input"
                value={card.recipient}
                readOnly={!editing}
                maxLength={16}
                spellCheck={false}
                onChange={(event) => onChange({ ...card, recipient: event.target.value })}
                aria-label="收件人"
              />
            </div>

            <div className="card-message-wrap">
              <label className="sr-only" htmlFor="card-message">
                祝福语
              </label>
              <textarea
                id="card-message"
                className="card-message"
                value={card.message}
                readOnly={!editing}
                maxLength={80}
                rows={3}
                spellCheck={false}
                onChange={(event) => onChange({ ...card, message: event.target.value })}
                aria-label="祝福语"
              />
              {editing && <span className="card-count">{card.message.length}/80</span>}
            </div>

            <div className="card-sign">
              <span>——</span>
              <input
                className="card-sign__input"
                value={card.sender}
                readOnly={!editing}
                maxLength={16}
                spellCheck={false}
                onChange={(event) => onChange({ ...card, sender: event.target.value })}
                aria-label="署名"
              />
            </div>

            <div className="card-actions">
              <button type="button" className="seal-button" onClick={onConfirm} aria-label="确认并开启圣诞树">
                <span className="seal-button__seal">
                  <StarIcon />
                </span>
                <span className="seal-button__copy">
                  <strong>确认开启</strong>
                  <small>ENTER THE STARRY NIGHT</small>
                </span>
                <span className="seal-button__shine" aria-hidden="true" />
              </button>
              <p className="card-hint">轻触确认，万千星光将为你聚成一棵圣诞树</p>
            </div>
          </div>
        </article>
      </div>

      <footer className="card-footer">MADE WITH STARS &amp; WISHES · {year}</footer>
    </div>
  );
};
