import React from 'react';
import { Card, RANK_META, SUIT_META } from '../game/types';
import {
  isPenaltyCard,
  isQuestionCard,
  isSkipCard,
  isWildCard,
} from '../game/engine';

interface PlayingCardProps {
  card: Card;
  isPlayable?: boolean;
  isSelected?: boolean;
  selectionOrder?: number;
  size?: 'md' | 'lg';
  onClick?: () => void;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  isPlayable = true,
  isSelected = false,
  selectionOrder,
  size = 'md',
  onClick,
}) => {
  const suitMeta = SUIT_META[card.suit];
  const rankMeta = RANK_META[card.rank];

  const specialHint = isWildCard(card)
    ? 'WILD'
    : isQuestionCard(card)
      ? 'ASK'
      : isSkipCard(card)
        ? 'SKIP'
        : isPenaltyCard(card)
          ? `+${rankMeta.penaltyValue}`
          : null;

  const dimensions =
    size === 'lg'
      ? 'w-[74px] h-[106px] sm:w-[104px] sm:h-[148px]'
      : 'w-[66px] h-[96px] sm:w-[90px] sm:h-[130px]';

  const interactiveClasses = onClick
    ? isPlayable || isSelected
      ? 'cursor-pointer hover:-translate-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8A524]'
      : 'cursor-not-allowed opacity-45'
    : 'cursor-default';

  const borderClasses = isSelected
    ? 'border-2 border-[#F3CA52] -translate-y-2.5 sm:-translate-y-3 shadow-[0_12px_24px_rgba(0,0,0,0.5)]'
    : isPlayable && onClick
      ? 'border border-[#D8A524]/80 shadow-[0_6px_14px_rgba(0,0,0,0.34)]'
      : 'border border-[#D5CEBC] shadow-[0_4px_10px_rgba(0,0,0,0.28)]';

  const textColor = suitMeta.isRed ? 'text-[#C62828]' : 'text-[#1B1F1B]';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick || (!isPlayable && !isSelected)}
      aria-label={`${rankMeta.displayName} of ${suitMeta.displayName}`}
      className={`relative shrink-0 select-none rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#FAF7EE] to-[#F1EBDA] transition-transform duration-150 ease-out flex flex-col justify-between p-1 sm:p-1.5 text-left ${dimensions} ${borderClasses} ${interactiveClasses}`}
    >
      <div className="w-full h-full rounded-[9px] sm:rounded-[11px] border border-[#D8A524]/20 p-1 sm:p-1.5 flex flex-col justify-between">
        {/* Top-left rank and suit */}
        <div className={`flex flex-col items-center leading-none w-fit ${textColor}`}>
          <span className="text-xs sm:text-lg font-extrabold tracking-tight tabular-nums">
            {rankMeta.label}
          </span>
          <span className="text-[11px] sm:text-base">{suitMeta.symbol}</span>
        </div>

        {/* Center suit & tactical cue */}
        <div
          className={`flex flex-col items-center justify-center leading-none ${textColor}`}
        >
          <span className="text-xl sm:text-4xl drop-shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
            {suitMeta.symbol}
          </span>
          {specialHint && (
            <span className="mt-0.5 sm:mt-1 text-[8px] sm:text-[10px] font-extrabold tracking-wider sm:tracking-widest uppercase opacity-80">
              {specialHint}
            </span>
          )}
        </div>

        {/* Bottom-right mirrored index */}
        <div
          className={`flex flex-col items-center leading-none w-fit self-end rotate-180 ${textColor}`}
        >
          <span className="text-xs sm:text-lg font-extrabold tracking-tight tabular-nums">
            {rankMeta.label}
          </span>
          <span className="text-[11px] sm:text-base">{suitMeta.symbol}</span>
        </div>
      </div>

      {/* Selection sequence number for Question/Answer combos */}
      {selectionOrder !== undefined && (
        <span className="absolute -top-2 -right-2 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#D8A524] text-[#1A1400] text-[10px] sm:text-xs font-extrabold flex items-center justify-center shadow-md tabular-nums">
          {selectionOrder}
        </span>
      )}
    </button>
  );
};

interface CardBackProps {
  countLabel?: string;
  size?: 'sm' | 'lg';
  highlight?: boolean;
  onClick?: () => void;
}

export const CardBack: React.FC<CardBackProps> = ({
  countLabel,
  size = 'lg',
  highlight = false,
  onClick,
}) => {
  const dimensions =
    size === 'sm'
      ? 'w-[40px] h-[56px] sm:w-[50px] sm:h-[72px]'
      : 'w-[74px] h-[106px] sm:w-[104px] sm:h-[148px]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      {...(onClick
        ? {
            type: 'button' as const,
            onClick,
            'aria-label': 'Draw card from deck',
          }
        : {})}
      className={`relative shrink-0 rounded-xl sm:rounded-2xl bg-[#0E270E] p-1 sm:p-1.5 transition-transform duration-150 ${dimensions} ${
        highlight
          ? 'border-2 border-[#F3CA52] shadow-[0_0_24px_rgba(216,165,36,0.32)] cursor-pointer hover:-translate-y-1'
          : onClick
            ? 'border border-[#D8A524]/75 cursor-pointer hover:-translate-y-1 shadow-[0_6px_14px_rgba(0,0,0,0.38)]'
            : 'border border-[#D8A524]/60 shadow-[0_4px_10px_rgba(0,0,0,0.3)]'
      }`}
    >
      <div className="relative w-full h-full rounded-[8px] sm:rounded-[10px] bg-gradient-to-br from-[#194219] to-[#0B200B] border border-[#D8A524]/35 flex flex-col items-center justify-center overflow-hidden">
        {/* Savannah geometric diamond lattice */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 120"
          className="absolute inset-0 w-full h-full opacity-30 pointer-events-none"
        >
          <polygon
            points="40,14 66,60 40,106 14,60"
            fill="none"
            stroke="#D8A524"
            strokeWidth="1.4"
          />
          <polygon
            points="40,28 56,60 40,92 24,60"
            fill="none"
            stroke="#D8A524"
            strokeWidth="1"
          />
        </svg>

        {countLabel !== undefined ? (
          <div className="relative z-10 flex flex-col items-center">
            <span className="text-[9px] sm:text-[10px] font-bold tracking-widest text-[#D8A524]">
              DECK
            </span>
            <span className="mt-0.5 text-lg sm:text-2xl font-extrabold text-white tabular-nums">
              {countLabel}
            </span>
          </div>
        ) : (
          <span className="relative z-10 text-[#D8A524] text-xs sm:text-sm">◆</span>
        )}
      </div>
    </Tag>
  );
};
