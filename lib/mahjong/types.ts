// 麻雀牌の種類
export enum TileType {
  // 数牌
  MANZU = 'manzu',  // 萬子
  PINZU = 'pinzu',  // 筒子
  SOUZU = 'souzu',  // 索子

  // 字牌
  TON = 'ton',      // 東
  NAN = 'nan',      // 南
  SHA = 'sha',      // 西
  PEI = 'pei',      // 北
  HAKU = 'haku',    // 白
  HATSU = 'hatsu',  // 發
  CHUN = 'chun',    // 中
}

// 麻雀牌クラス
export class Tile {
  type: TileType;
  number: number | null; // 数牌の場合1-9、字牌の場合null

  constructor(type: TileType, number: number | null = null) {
    this.type = type;
    this.number = number;
  }

  // 牌を文字列表現に変換（例: 1m, 5p, 東, 中）
  toString(): string {
    if (this.isNumberTile()) {
      return `${this.number}${this.type.charAt(0)}`;
    }
    // 字牌の表記
    const kanjiMap: Record<string, string> = {
      'ton': '東',
      'nan': '南',
      'sha': '西',
      'pei': '北',
      'haku': '白',
      'hatsu': '発',
      'chun': '中',
    };
    return kanjiMap[this.type] || this.type;
  }

  // 数牌かどうか
  isNumberTile(): boolean {
    return [TileType.MANZU, TileType.PINZU, TileType.SOUZU].includes(this.type);
  }

  // 字牌かどうか
  isHonorTile(): boolean {
    return !this.isNumberTile();
  }

  // 牌が等しいか
  equals(other: Tile): boolean {
    return this.type === other.type && this.number === other.number;
  }

  // 牌のID（ハッシュ用）
  getId(): string {
    return `${this.type}-${this.number || ''}`;
  }
}

// 山（牌山）を作成
export function createWall(): Tile[] {
  const wall: Tile[] = [];

  // 数牌: 各色1-9が4枚ずつ
  for (const type of [TileType.MANZU, TileType.PINZU, TileType.SOUZU]) {
    for (let num = 1; num <= 9; num++) {
      for (let i = 0; i < 4; i++) {
        wall.push(new Tile(type, num));
      }
    }
  }

  // 字牌: 各種4枚ずつ
  const honors = [TileType.TON, TileType.NAN, TileType.SHA, TileType.PEI, TileType.HAKU, TileType.HATSU, TileType.CHUN];
  for (const type of honors) {
    for (let i = 0; i < 4; i++) {
      wall.push(new Tile(type));
    }
  }

  return shuffle(wall);
}

// Fisher-Yatesシャッフル
function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 役の種類
export enum Yaku {
  RIICHI = 'riichi',              // 立直
  IPPATSU = 'ippatsu',            // 一発
  TSUMO = 'tsumo',                // 門前清自摸和
  TANYAO = 'tanyao',              // 断么九
  PINFU = 'pinfu',                // 平和
  YAKUHAI_TON = 'yakuhai_ton',   // 役牌（東）
  YAKUHAI_NAN = 'yakuhai_nan',   // 役牌（南）
  YAKUHAI_SHA = 'yakuhai_sha',   // 役牌（西）
  YAKUHAI_PEI = 'yakuhai_pei',   // 役牌（北）
  YAKUHAI_HAKU = 'yakuhai_haku', // 役牌（白）
  YAKUHAI_HATSU = 'yakuhai_hatsu', // 役牌（発）
  YAKUHAI_CHUN = 'yakuhai_chun', // 役牌（中）
}

// 役の定義（役名と翻数）
export const YAKU_DEFINITION: Record<Yaku, { name: string; han: number; minHan?: number }> = {
  [Yaku.RIICHI]: { name: '立直', han: 1 },
  [Yaku.IPPATSU]: { name: '一発', han: 1 },
  [Yaku.TSUMO]: { name: '門前清自摸和', han: 1 },
  [Yaku.TANYAO]: { name: '断么九', han: 1 },
  [Yaku.PINFU]: { name: '平和', han: 1 },
  [Yaku.YAKUHAI_TON]: { name: '役牌（東）', han: 1 },
  [Yaku.YAKUHAI_NAN]: { name: '役牌（南）', han: 1 },
  [Yaku.YAKUHAI_SHA]: { name: '役牌（西）', han: 1 },
  [Yaku.YAKUHAI_PEI]: { name: '役牌（北）', han: 1 },
  [Yaku.YAKUHAI_HAKU]: { name: '役牌（白）', han: 1 },
  [Yaku.YAKUHAI_HATSU]: { name: '役牌（発）', han: 1 },
  [Yaku.YAKUHAI_CHUN]: { name: '役牌（中）', han: 1 },
};

// プレイヤー情報
export interface Player {
  id: number;        // 0-3
  name: string;      // プレイヤー名
  score: number;     // 点数
  hand: Tile[];      // 手牌
  melds: Meld[];     // 副露（チー/ポン/カン）
  isRiichi: boolean; // リーチ状態
  seat: Seat;        // 席（東/南/西/北）
}

// 席の種類
export enum Seat {
  TON = 'ton',
  NAN = 'nan',
  SHA = 'sha',
  PEI = 'pei',
}

// 副露（面子）
export enum MeldType {
  PON = 'pon',       // ポン
  CHI = 'chi',       // チー
  MINKAN = 'minkan', // 明カン
  ANKAN = 'ankan',   // 暗カン
}

export interface Meld {
  type: MeldType;
  tiles: Tile[];
  fromPlayer: number; // 誰から鳴いたか
}

// ゲーム状態
export interface GameState {
  players: Player[];
  wall: Tile[];
  discards: Tile[][]; // 各プレイヤーの捨て牌
  currentPlayer: number; // 現在のプレイヤー
  dealerPlayer: number;  // 親のプレイヤー
  round: number;         // 局数
  honbaCount: number;   // 本場数
  remainingTiles: number; // 残り牌数
  lastDrawnTile: Tile | null; // 最後に引いた牌
  riichiDeclares: number; // リーチ宣言の人数
  lastDiscard: { player: number; tile: Tile } | null; // 最後の捨て牌
}
