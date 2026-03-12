'use client';

import { Player } from '@/lib/mahjong/types';
import { MahjongTile } from './tile';

interface HandProps {
  player: Player;
  isCurrentPlayer: boolean;
  onTileClick?: (index: number) => void;
  selectedTile?: number | null;
  showHidden?: boolean; // 他プレイヤーの手牌を伏せる
}

export function MahjongHand({ player, isCurrentPlayer, onTileClick, selectedTile, showHidden = false }: HandProps) {
  // ツモった牌を最後に表示
  const displayHand = [...player.hand];

  return (
    <div className="flex flex-col items-center">
      {isCurrentPlayer && (
        <div className="mb-2 text-xs font-bold text-yellow-300 animate-pulse">
          ▼ 現在のプレイヤー ▼
        </div>
      )}

      <div className="flex gap-0.5 bg-green-900 bg-opacity-30 p-3 rounded-lg border border-green-600">
        {showHidden ? (
          // 他プレイヤー：牌を伏せて表示
          displayHand.map((_, index) => (
            <div
              key={index}
              className="w-10 h-14 bg-gradient-to-b from-blue-900 to-blue-950 border border-blue-800 rounded-sm shadow-md"
            />
          ))
        ) : (
          // 自プレイヤー：牌を表示
          displayHand.map((tile, index) => (
            <div
              key={`${tile.getId()}-${index}`}
              className={selectedTile === index ? 'mt-0' : 'mt-0'}
              style={{ transform: selectedTile === index ? 'translateY(-8px)' : 'translateY(0)' }}
            >
              <MahjongTile
                tile={tile}
                onClick={() => onTileClick?.(index)}
                selectable={isCurrentPlayer && onTileClick !== undefined}
                selected={selectedTile === index}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
