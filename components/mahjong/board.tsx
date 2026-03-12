'use client';

import { useState, useEffect } from 'react';
import { MahjongGame } from '@/lib/mahjong/game';
import { GameState, Tile, Yaku, YAKU_DEFINITION } from '@/lib/mahjong/types';
import { MahjongHand } from './hand';
import { MahjongDiscard } from './discard';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface GameBoardProps {
  onGameOver?: (winner: number) => void;
}

export function MahjongBoard({ onGameOver }: GameBoardProps) {
  const [game] = useState(() => new MahjongGame());
  const [state, setState] = useState<GameState>(game.getState());
  const [selectedTile, setSelectedTile] = useState<number | null>(null);
  const [gameMessage, setGameMessage] = useState<string>('');
  const [showResult, setShowResult] = useState(false);

  const currentPlayer = state.players[state.currentPlayer];
  const isPlayerTurn = state.currentPlayer === 0; // プレイヤーのターンか

  // ツモ動作
  const drawTile = () => {
    const tile = game.drawTile(state.currentPlayer);
    if (tile === null) {
      // 流局
      endGame(null);
      return;
    }
    setState(game.getState());

    // AIのターンなら自動で進める
    if (state.currentPlayer !== 0) {
      setTimeout(() => aiTurn(), 500);
    }
  };

  // 捨て牌
  const discardTile = (tileIndex: number) => {
    game.discardTile(state.currentPlayer, tileIndex);
    setSelectedTile(null);
    setState(game.getState());

    // ロン判定
    const player0 = state.players[0];
    const discardPlayer = state.lastDiscard?.player;
    if (discardPlayer !== undefined && discardPlayer !== 0) {
      const ronCheck = game.checkRonWin(0);
      if (ronCheck.canWin) {
        handleWin(0, ronCheck.yaku, ronCheck.han, false);
        return;
      }
    }

    // ツモアガリ判定
    const tsumoCheck = game.checkTsumoWin(state.currentPlayer);
    if (tsumoCheck.canWin && state.currentPlayer === 0) {
      // プレイヤーがツモアガり可能
      setGameMessage('ツモアガリ可能！ツモを選択してください。');
      return;
    }

    game.nextPlayer();
    setState(game.getState());

    // 次のプレイヤーがAIなら自動ツモ
    if (state.currentPlayer !== 0) {
      setTimeout(() => drawTile(), 500);
    }
  };

  // リーチ宣言
  const declareRiichi = () => {
    if (selectedTile === null) {
      setGameMessage('リーチする牌を選択してください。');
      return;
    }

    const success = game.declareRiichi(0, selectedTile);
    if (success) {
      setGameMessage('リーチ宣言！');
      setSelectedTile(null);
      setState(game.getState());

      // ロン判定
      for (let i = 1; i < 4; i++) {
        const ronCheck = game.checkRonWin(i);
        if (ronCheck.canWin) {
          handleWin(i, ronCheck.yaku, ronCheck.han, false);
          return;
        }
      }

      game.nextPlayer();
      setState(game.getState());
      setTimeout(() => drawTile(), 500);
    }
  };

  // ツモアガリ
  const tsumoWin = () => {
    const tsumoCheck = game.checkTsumoWin(0);
    if (tsumoCheck.canWin) {
      handleWin(0, tsumoCheck.yaku, tsumoCheck.han, true);
    }
  };

  // アガリ処理
  const handleWin = (winner: number, yaku: Yaku[], han: number, isTsumo: boolean) => {
    const scores = game.calculateScore(winner, isTsumo, han);

    state.players[winner].score += scores.winner;
    if (isTsumo && scores.others) {
      for (let i = 0; i < 4; i++) {
        if (i !== winner) {
          state.players[i].score -= scores.others[i];
        }
      }
    } else {
      const loser = state.lastDiscard?.player ?? 0;
      state.players[loser].score -= scores.winner;
    }

    const yakuNames = yaku.map(y => YAKU_DEFINITION[y].name).join(', ');
    const message = `${state.players[winner].name}アガリ！役: ${yakuNames} (${han}翻)`;
    setGameMessage(message);
    setShowResult(true);
    setState(game.getState());
  };

  // ゲーム終了
  const endGame = (winner: number | null) => {
    if (winner !== null) {
      onGameOver?.(winner);
    } else {
      setGameMessage('流局');
    }
    setShowResult(true);
  };

  // ゲーム再開
  const restartGame = () => {
    const newGame = new MahjongGame();
    // @ts-ignore - 直接stateを置き換え
    game.state = newGame.getState();
    setState(newGame.getState());
    setShowResult(false);
    setGameMessage('');
    setSelectedTile(null);
  };

  // AIの行動（ランダムに捨てる）
  const aiTurn = () => {
    const hand = state.players[state.currentPlayer].hand;
    if (hand.length === 0) return;

    // ランダムに捨てる牌を選択
    const randomIndex = Math.floor(Math.random() * hand.length);
    discardTile(randomIndex);
  };

  // ゲーム開始時に自動ツモ
  useEffect(() => {
    if (state.currentPlayer === 0 && state.remainingTiles === 136) {
      setTimeout(() => drawTile(), 500);
    }
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 px-4">
      {/* ゲーム情報ヘッダー */}
      <div className="w-full max-w-6xl bg-gray-800 text-white py-2 px-4 rounded-t-lg">
        <div className="flex justify-between items-center">
          <div className="font-bold">東風戦</div>
          <div className="text-sm text-gray-300">
            残り牌: {state.remainingTiles} | 本場: {state.honbaCount} | リーチ棒: {state.riichiDeclares}
          </div>
        </div>
      </div>

      {/* 天鳳風テーブル */}
      <Card className="w-full max-w-6xl bg-gradient-to-b from-green-700 to-green-800 border-4 border-green-900 rounded-lg shadow-2xl">
        <div className="p-6">

          {/* 上部：上家の捨て牌と手牌 */}
          <div className="flex justify-between items-start mb-8">
            {/* 左側：西家 */}
            <div className="flex flex-col items-center">
              <MahjongDiscard
                discards={state.discards[1]}
                playerName={`${state.players[1].name} (${state.players[1].score}点)`}
                isRiichiDiscard={state.players[1].isRiichi}
              />
              <div className="mt-2">
                <MahjongHand
                  player={state.players[1]}
                  isCurrentPlayer={state.currentPlayer === 1}
                  showHidden={true}
                />
              </div>
            </div>

            {/* 中央：北家（対面） */}
            <div className="flex flex-col items-center">
              <MahjongDiscard
                discards={state.discards[2]}
                playerName={`${state.players[2].name} (${state.players[2].score}点)`}
                isRiichiDiscard={state.players[2].isRiichi}
              />
              <div className="mt-2">
                <MahjongHand
                  player={state.players[2]}
                  isCurrentPlayer={state.currentPlayer === 2}
                  showHidden={true}
                />
              </div>
            </div>

            {/* 右側：東家 */}
            <div className="flex flex-col items-center">
              <MahjongDiscard
                discards={state.discards[3]}
                playerName={`${state.players[3].name} (${state.players[3].score}点)`}
                isRiichiDiscard={state.players[3].isRiichi}
              />
              <div className="mt-2">
                <MahjongHand
                  player={state.players[3]}
                  isCurrentPlayer={state.currentPlayer === 3}
                  showHidden={true}
                />
              </div>
            </div>
          </div>

          {/* 下部：自分のエリア */}
          <div className="flex gap-6">
            {/* 左：自分の捨て牌 */}
            <div className="flex-1">
              <MahjongDiscard
                discards={state.discards[0]}
                playerName={`${state.players[0].name} (${state.players[0].score}点)`}
                isRiichiDiscard={state.players[0].isRiichi}
              />
            </div>

            {/* 右：自分の手牌 */}
            <div className="flex-1">
              <MahjongHand
                player={state.players[0]}
                isCurrentPlayer={state.currentPlayer === 0}
                onTileClick={isPlayerTurn ? (index) => setSelectedTile(index) : undefined}
                selectedTile={selectedTile}
              />
            </div>
          </div>

          {/* アクションボタン */}
          {isPlayerTurn && !showResult && (
            <div className="mt-6 flex gap-4 justify-center bg-gray-900 bg-opacity-50 py-3 rounded-lg">
              {selectedTile !== null && (
                <>
                  <Button onClick={() => discardTile(selectedTile)} className="bg-white text-gray-900 hover:bg-gray-100">
                    {selectedTile === currentPlayer.hand.length - 1 ? 'ツモ切り' : '捨てる'}
                  </Button>
                  {currentPlayer.hand.length === 14 && (
                    <Button onClick={declareRiichi} variant="outline" className="border-white text-white hover:bg-white hover:text-gray-900" disabled={currentPlayer.score < 1000}>
                      リーチ
                    </Button>
                  )}
                </>
              )}
              {gameMessage.includes('ツモアガリ可能') && (
                <Button onClick={tsumoWin} className="bg-red-600 hover:bg-red-700">
                  ツモ
                </Button>
              )}
            </div>
          )}

          {/* ゲームメッセージ */}
          {gameMessage && (
            <div className="mt-4 text-center text-xl font-bold text-white bg-gray-900 bg-opacity-70 py-3 rounded-lg">
              {gameMessage}
            </div>
          )}

          {/* 結果画面 */}
          {showResult && (
            <div className="mt-6 text-center">
              <Button onClick={restartGame} size="lg" className="bg-white text-gray-900 hover:bg-gray-100">
                再戦
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
