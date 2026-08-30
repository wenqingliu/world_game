export type GameMode = 'PvP' | 'PvAI'
export type PieceKind = 'K' | 'G' | 'S' | 'N' | 'L' | 'B' | 'R' | 'P'
export type Side = 's' | 'g' // 先手 / 後手 (sente / gote)
export type Piece = { kind: PieceKind; side: Side; promoted: boolean } | null
