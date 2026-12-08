import type { MouseEvent } from 'react';
import { ENERGY_CELLS, SGX_BRAND_ASSETS } from '../data/sgxCatalog';
import type { AppTab } from '../types/sgx';

interface EnergyCellChipProps {
  tab: AppTab;
  collectedCells: string[];
  overdriveActive: boolean;
  onCollect: (cellId: string, x: number, y: number) => void;
}

export function EnergyCellChip({
  tab,
  collectedCells,
  overdriveActive,
  onCollect
}: EnergyCellChipProps) {
  const cell = ENERGY_CELLS.find((c) => c.tab === tab);
  if (!cell || collectedCells.includes(cell.id)) return null;

  const xpValue = overdriveActive ? cell.xp * 2 : cell.xp;

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    onCollect(cell.id, e.clientX, e.clientY);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`sgx-energy-cell group inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 border font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors ${
        overdriveActive
          ? 'border-[#FDCC0D] bg-[#FDCC0D]/15 text-[#FDCC0D]'
          : 'border-[#00DDFF]/50 bg-[#05080F]/85 text-[#00DDFF] hover:border-[#FDCC0D] hover:text-[#FDCC0D]'
      }`}
      aria-label={`Recoger ${cell.label} (+${xpValue} XP)`}
      title={`${cell.label} · +${xpValue} XP`}
    >
      <img
        src={SGX_BRAND_ASSETS.boltSvg}
        alt=""
        aria-hidden="true"
        className="w-4 h-4 object-contain"
      />
      <span>
        {cell.label} · +{xpValue} XP{overdriveActive ? ' (2×)' : ''}
      </span>
    </button>
  );
}
