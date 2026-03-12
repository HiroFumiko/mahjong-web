'use client';

import { Tile } from '@/lib/mahjong/types';
import { MahjongTile } from './tile';

interface DiscardProps {
  discards: Tile[];
  isRiichiDiscard?: boolean;
  playerName: string;
}

export function MahjongDiscard({ discards, isRiichiDiscard, playerName }: DiscardProps) {
  return (
    <div className="flex flex-col items-center">
      <div className="mb-2 text-sm font-bold text-green-100">{playerName}</div>
      <div className="grid grid-cols-6 gap-0.5 bg-green-900 bg-opacity-50 p-2 rounded-lg border border-green-600">
        {Array.from({ length: 6 }).map((_, rowIndex) =>
          Array.from({ length: 6 }).map((_, colIndex) => {
            const tileIndex = rowIndex * 6 + colIndex;
            const tile = discards[tileIndex];
            return (
              <div key={`${rowIndex}-${colIndex}`} className="aspect-square">
                {tile ? (
                  <MahjongTile
                    tile={tile}
                    size="sm"
                    selectable={false}
                  />
                ) : (
                  <div className="w-full h-full bg-green-800 bg-opacity-30 rounded-sm" />
                )}
              </div>
            );
          })
        )}
      </div>
      {isRiichiDiscard && (
        <div className="mt-2 text-xs text-yellow-300 font-bold">[リーチ宣言牌]</div>
      )}
    </div>
  );
}
