export type GameMode = 'PvP' | 'PvAI'
export type PieceKind = 'K' | 'A' | 'E' | 'H' | 'R' | 'C' | 'P'
export type Side = 'r' | 'b'
export type Piece = { kind: PieceKind; side: Side } | null
