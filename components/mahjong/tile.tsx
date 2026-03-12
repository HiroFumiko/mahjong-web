'use client';

import { Tile } from '@/lib/mahjong/types';

interface TileProps {
  tile: Tile;
  onClick?: () => void;
  selectable?: boolean;
  selected?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function MahjongTile({ tile, onClick, selectable = false, selected = false, size = 'md' }: TileProps) {
  const sizeClasses = {
    sm: 'w-7 h-9 text-xs',
    md: 'w-10 h-14 text-sm',
    lg: 'w-14 h-18 text-base',
  };

  // 牌の色
  const getTileColor = () => {
    if (tile.type === 'manzu') return 'text-red-700';
    if (tile.type === 'pinzu') return 'text-green-700';
    if (tile.type === 'souzu') return 'text-blue-700';
    return 'text-gray-800';
  };

  // 牌の表示文字
  const getTileDisplay = () => {
    if (tile.isNumberTile()) {
      return (
        <span className="flex flex-col items-center justify-center h-full">
          <span className={`text-xl font-black ${getTileColor()} leading-tight`}>{tile.number}</span>
          <span className={`text-base ${getTileColor()} leading-tight font-bold`}>
            {tile.type === 'manzu' ? '萬' : tile.type === 'pinzu' ? '筒' : '索'}
          </span>
        </span>
      );
    }
    return (
      <span className={`text-2xl font-black ${getTileColor()} flex items-center justify-center h-full leading-none`}>
        {tile.toString()}
      </span>
    );
  };

  const baseClasses = `
    ${sizeClasses[size]}
    bg-gradient-to-br from-white to-gray-200
    border-2 border-gray-300 rounded shadow-md
    cursor-pointer
    transition-all duration-200
    ${selectable ? 'hover:border-yellow-500 hover:shadow-lg hover:-translate-y-1' : ''}
    ${selected ? 'border-yellow-500 shadow-xl -translate-y-2 z-10' : ''}
  `;

  return (
    <button onClick={onClick} className={baseClasses} disabled={!selectable}>
      {getTileDisplay()}
    </button>
  );
}
