import { GameState, Player, Seat, Tile, Yaku, YAKU_DEFINITION, MeldType, createWall } from './types';

// 局の風
export const SEAT_ORDER: Seat[] = [Seat.TON, Seat.NAN, Seat.SHA, Seat.PEI];

// 初期点数
export const INITIAL_SCORE = 25000;

export class MahjongGame {
  state: GameState;

  constructor() {
    this.state = this.initializeGame();
  }

  // ゲーム初期化
  private initializeGame(): GameState {
    const wall = createWall();
    const players = this.createPlayers(wall);

    // 親が1枚引く（配牌は14枚）
    const dealer = players[0];
    dealer.hand.push(wall.pop()!);

    return {
      players,
      wall,
      discards: [[], [], [], []],
      currentPlayer: 0, // 親から開始
      dealerPlayer: 0,
      round: 1,
      honbaCount: 0,
      remainingTiles: wall.length,
      lastDrawnTile: dealer.hand[dealer.hand.length - 1],
      riichiDeclares: 0,
      lastDiscard: null,
    };
  }

  // プレイヤー作成と配牌
  private createPlayers(wall: Tile[]): Player[] {
    const players: Player[] = [
      { id: 0, name: 'あなた', score: INITIAL_SCORE, hand: [], melds: [], isRiichi: false, seat: Seat.TON },
      { id: 1, name: '西家', score: INITIAL_SCORE, hand: [], melds: [], isRiichi: false, seat: Seat.NAN },
      { id: 2, name: '北家', score: INITIAL_SCORE, hand: [], melds: [], isRiichi: false, seat: Seat.SHA },
      { id: 3, name: '東家', score: INITIAL_SCORE, hand: [], melds: [], isRiichi: false, seat: Seat.PEI },
    ];

    // 配牌：親は13枚、子は13枚引く
    for (let i = 0; i < 52; i++) {
      const playerIndex = i % 4;
      players[playerIndex].hand.push(wall.pop()!);
    }

    // 手牌をソート
    players.forEach(player => this.sortHand(player));

    return players;
  }

  // ツモ（牌を引く）
  drawTile(playerIndex: number): Tile | null {
    if (this.state.remainingTiles <= 0) {
      return null; // 流局
    }

    const player = this.state.players[playerIndex];
    const tile = this.state.wall.pop()!;

    player.hand.push(tile);
    this.state.lastDrawnTile = tile;
    this.state.remainingTiles--;

    return tile;
  }

  // 捨て牌
  discardTile(playerIndex: number, tileIndex: number): void {
    const player = this.state.players[playerIndex];

    // ツモ牌を捨てる場合
    const isDiscardingTsumoTile = this.state.lastDrawnTile !== null && tileIndex === player.hand.length - 1;

    // ツモ牌の場合は最後の牌を捨てる
    const actualIndex = isDiscardingTsumoTile ? player.hand.length - 1 : tileIndex;
    const tile = player.hand.splice(actualIndex, 1)[0];

    this.state.discards[playerIndex].push(tile);
    this.state.lastDiscard = { player: playerIndex, tile };
    this.state.lastDrawnTile = null;

    // 手牌を再ソート
    this.sortHand(player);
  }

  // 次のプレイヤーへ
  nextPlayer(): void {
    this.state.currentPlayer = (this.state.currentPlayer + 1) % 4;
  }

  // 手牌をソート
  private sortHand(player: Player): void {
    player.hand.sort((a, b) => {
      const typeOrder = ['manzu', 'pinzu', 'souzu', 'ton', 'nan', 'sha', 'pei', 'haku', 'hatsu', 'chun'];
      const typeA = a.type;
      const typeB = b.type;
      const typeDiff = typeOrder.indexOf(typeA) - typeOrder.indexOf(typeB);
      if (typeDiff !== 0) return typeDiff;

      if (a.number !== null && b.number !== null) {
        return a.number - b.number;
      }
      return 0;
    });
  }

  // リーチ宣言
  declareRiichi(playerIndex: number, discardIndex: number): boolean {
    const player = this.state.players[playerIndex];

    // 条件チェック
    if (player.isRiichi) return false;
    if (player.hand.length !== 14) return false;
    if (player.score < 1000) return false;

    player.isRiichi = true;
    player.score -= 1000; // リーチ棒を払う
    this.state.riichiDeclares++;

    // リーチ牌を捨てる
    this.discardTile(playerIndex, discardIndex);

    return true;
  }

  // ツモアガリ判定
  checkTsumoWin(playerIndex: number): { canWin: boolean; yaku: Yaku[]; han: number } {
    const player = this.state.players[playerIndex];
    const hand = [...player.hand];

    // シャンテン数計算（簡易版）
    const shanten = this.calculateShanten(hand);
    if (shanten !== -1) {
      return { canWin: false, yaku: [], han: 0 };
    }

    // 役判定（簡易版）
    const yaku: Yaku[] = [];

    // ツモ役
    if (player.hand.length === 14) {
      yaku.push(Yaku.TSUMO);
    }

    // リーチ役
    if (player.isRiichi) {
      yaku.push(Yaku.RIICHI);
    }

    // 断么九判定
    if (this.isTanyao(hand)) {
      yaku.push(Yaku.TANYAO);
    }

    // 翻数計算
    const han = yaku.reduce((sum, y) => sum + YAKU_DEFINITION[y].han, 0);

    return { canWin: han >= 1, yaku, han };
  }

  // ロンアガリ判定
  checkRonWin(playerIndex: number): { canWin: boolean; yaku: Yaku[]; han: number } {
    if (!this.state.lastDiscard) {
      return { canWin: false, yaku: [], han: 0 };
    }

    const player = this.state.players[playerIndex];
    const hand = [...player.hand, this.state.lastDiscard.tile];

    const shanten = this.calculateShanten(hand);
    if (shanten !== -1) {
      return { canWin: false, yaku: [], han: 0 };
    }

    const yaku: Yaku[] = [];

    // リーチ役
    if (player.isRiichi) {
      yaku.push(Yaku.RIICHI);
    }

    // 断么九判定
    if (this.isTanyao(hand)) {
      yaku.push(Yaku.TANYAO);
    }

    const han = yaku.reduce((sum, y) => sum + YAKU_DEFINITION[y].han, 0);

    return { canWin: han >= 1, yaku, han };
  }

  // シャンテン数計算（簡易版）
  private calculateShanten(hand: Tile[]): number {
    // 面子数と対子数を計算
    let meldCount = 0;
    let pairCount = 0;
    const sortedHand = [...hand].sort((a, b) => a.getId().localeCompare(b.getId()));

    // 暗刻を探す
    for (let i = 0; i < sortedHand.length - 2; i++) {
      if (sortedHand[i].equals(sortedHand[i + 1]) && sortedHand[i + 1].equals(sortedHand[i + 2])) {
        meldCount++;
        i += 2;
      }
    }

    // 順子を探す（数牌のみ）
    const numberTiles = sortedHand.filter(t => t.isNumberTile());
    for (let i = 0; i < numberTiles.length - 2; i++) {
      if (
        numberTiles[i].type === numberTiles[i + 1].type &&
        numberTiles[i].type === numberTiles[i + 2].type &&
        numberTiles[i].number === numberTiles[i + 1].number! - 1 &&
        numberTiles[i].number === numberTiles[i + 2].number! - 2
      ) {
        meldCount++;
        i += 2;
      }
    }

    // 対子を探す
    for (let i = 0; i < sortedHand.length - 1; i++) {
      if (sortedHand[i].equals(sortedHand[i + 1])) {
        pairCount++;
        i++;
      }
    }

    // シャンテン数 = 8 - (面子数 * 2 + 対子数)
    // 最大4面子1雀頭で完成
    const maxMelds = Math.min(4, meldCount);
    const shanten = 8 - (maxMelds * 2 + (pairCount > maxMelds ? 1 : pairCount));

    return Math.max(0, shanten);
  }

  // 断么九判定
  private isTanyao(hand: Tile[]): boolean {
    return hand.every(tile => {
      if (tile.type === 'manzu' || tile.type === 'pinzu' || tile.type === 'souzu') {
        return tile.number !== null && tile.number >= 2 && tile.number <= 8;
      }
      return false; // 字牌は么九扱い
    });
  }

  // ポン可能か判定
  canPon(playerIndex: number, tile: Tile): boolean {
    const player = this.state.players[playerIndex];

    // 既にポンしていないか確認
    if (player.melds.length >= 4) return false;

    // 同じ牌が2枚以上あるか確認
    const count = player.hand.filter(t => t.equals(tile)).length;
    return count >= 2;
  }

  // ポン実行
  pon(playerIndex: number, discardPlayerIndex: number, tileIndex: number): void {
    const player = this.state.players[playerIndex];
    const discardPlayer = this.state.players[discardPlayerIndex];

    // 捨て牌を取得
    const discardTile = this.state.discards[discardPlayerIndex].pop()!;

    // 手牌から同じ牌を2枚削除
    const matchingTiles = [];
    for (let i = player.hand.length - 1; i >= 0; i--) {
      if (player.hand[i].equals(discardTile)) {
        matchingTiles.push(player.hand.splice(i, 1)[0]);
        if (matchingTiles.length === 2) break;
      }
    }

    // 副露に追加
    player.melds.push({
      type: MeldType.PON,
      tiles: [discardTile, ...matchingTiles],
      fromPlayer: discardPlayerIndex,
    });

    // 次のプレイヤーに移動
    this.state.currentPlayer = playerIndex;
  }

  // チー可能か判定
  canChi(playerIndex: number, tile: Tile): { canChi: boolean; combinations?: { tiles: Tile[] }[] } {
    const player = this.state.players[playerIndex];

    // 既にチーしていないか確認
    if (player.melds.length >= 4) return { canChi: false };

    // 字牌はチーできない
    if (!tile.isNumberTile()) return { canChi: false };

    const combinations: { tiles: Tile[] }[] = [];

    // 順子のパターンを探す
    // パターン1: tile-2, tile-1, tile
    if (tile.number && tile.number > 2) {
      const tile1 = new Tile(tile.type, tile.number - 1);
      const tile2 = new Tile(tile.type, tile.number - 2);
      if (player.hand.some(t => t.equals(tile1)) && player.hand.some(t => t.equals(tile2))) {
        combinations.push({ tiles: [tile2, tile1, tile] });
      }
    }

    // パターン2: tile-1, tile, tile+1
    if (tile.number && tile.number > 1 && tile.number < 9) {
      const tile1 = new Tile(tile.type, tile.number - 1);
      const tile2 = new Tile(tile.type, tile.number + 1);
      if (player.hand.some(t => t.equals(tile1)) && player.hand.some(t => t.equals(tile2))) {
        combinations.push({ tiles: [tile1, tile, tile2] });
      }
    }

    // パターン3: tile, tile+1, tile+2
    if (tile.number && tile.number < 8) {
      const tile1 = new Tile(tile.type, tile.number + 1);
      const tile2 = new Tile(tile.type, tile.number + 2);
      if (player.hand.some(t => t.equals(tile1)) && player.hand.some(t => t.equals(tile2))) {
        combinations.push({ tiles: [tile, tile1, tile2] });
      }
    }

    return { canChi: combinations.length > 0, combinations };
  }

  // カン可能か判定
  canAnkan(playerIndex: number): { canAnkan: boolean; tiles?: Tile[] } {
    const player = this.state.players[playerIndex];

    // 既にカンしていないか確認
    const kanCount = player.melds.filter(m => m.type === MeldType.ANKAN || m.type === MeldType.MINKAN).length;
    if (kanCount >= 4) return { canAnkan: false };

    // 暗刻を探す
    for (let i = 0; i < player.hand.length - 3; i++) {
      const tile1 = player.hand[i];
      const tile2 = player.hand[i + 1];
      const tile3 = player.hand[i + 2];
      const tile4 = player.hand[i + 3];

      if (tile1.equals(tile2) && tile2.equals(tile3) && tile3.equals(tile4)) {
        return { canAnkan: true, tiles: [tile1, tile2, tile3, tile4] };
      }
    }

    return { canAnkan: false };
  }

  // 暗カン実行
  ankan(playerIndex: number, tileIndex: number): void {
    const player = this.state.players[playerIndex];
    const tile = player.hand[tileIndex];

    // 手牌から同じ牌を4枚削除
    const tilesToRemove = [];
    for (let i = player.hand.length - 1; i >= 0; i--) {
      if (player.hand[i].equals(tile)) {
        tilesToRemove.push(player.hand.splice(i, 1)[0]);
        if (tilesToRemove.length === 4) break;
      }
    }

    // 副露に追加
    player.melds.push({
      type: MeldType.ANKAN,
      tiles: tilesToRemove,
      fromPlayer: playerIndex,
    });

    // ドラ牌を追加（簡易版：1枚追加）
    const doraTile = this.state.wall.pop()!;
    player.hand.push(doraTile);
    this.state.remainingTiles--;

    // 手牌をソート
    this.sortHand(player);
  }

  // チー実行
  chi(playerIndex: number, discardPlayerIndex: number, tileIndex: number, combinationIndex: number): void {
    const player = this.state.players[playerIndex];
    const discardPlayer = this.state.players[discardPlayerIndex];

    // チー可能な組み合わせを取得
    const discardTile = this.state.discards[discardPlayerIndex][tileIndex];
    const chiResult = this.canChi(playerIndex, discardTile);

    if (!chiResult.canChi || !chiResult.combinations) return;

    const selectedCombination = chiResult.combinations[combinationIndex];

    // 捨て牌を削除
    this.state.discards[discardPlayerIndex].splice(tileIndex, 1);

    // 手牌から使用する牌を削除
    const tilesToRemove = selectedCombination.tiles.filter(t => !t.equals(discardTile));
    for (const tileToRemove of tilesToRemove) {
      const index = player.hand.findIndex(t => t.equals(tileToRemove));
      if (index !== -1) {
        player.hand.splice(index, 1);
      }
    }

    // 副露に追加
    player.melds.push({
      type: MeldType.CHI,
      tiles: selectedCombination.tiles,
      fromPlayer: discardPlayerIndex,
    });

    // 次のプレイヤーに移動
    this.state.currentPlayer = playerIndex;
  }

  // 点数計算（簡易版）
  calculateScore(winnerIndex: number, isTsumo: boolean, han: number): { winner: number; others?: number[] } {
    const fu = isTsumo ? 20 : 30; // 門前ツモ20符、ロン30符（簡易）

    // 満貫以上か判定
    if (han >= 5) {
      return isTsumo
        ? { winner: 12000, others: [4000, 4000, 4000] } // 親ツモ満貫
        : { winner: 12000 }; // 子ロン満貫（親払い）
    }

    // 基本点計算
    const basePoint = Math.floor(fu * Math.pow(2, han + 2));

    if (isTsumo) {
      const isDealer = this.state.dealerPlayer === winnerIndex;
      if (isDealer) {
        // 親ツモ：子から8000点ずつ
        return { winner: 8000, others: [2000, 2000, 2000] };
      } else {
        // 子ツモ：親4000点、子2000点
        return { winner: 6000, others: [4000, 2000, 2000] };
      }
    } else {
      // ロン
      const isDealer = this.state.dealerPlayer === winnerIndex;
      const points = Math.min(basePoint, 12000);
      return { winner: isDealer ? points * 2 : points };
    }
  }

  // ゲーム状態の取得
  getState(): GameState {
    return this.state;
  }
}
