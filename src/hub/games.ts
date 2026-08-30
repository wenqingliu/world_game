export type GameId =
  | 'renju'
  | 'othello'
  | 'chinese-checkers'
  | 'blackjack'
  | 'uno'
  | 'darts'
  | 'pool'
  | 'domino'
  | 'mancala'
  | 'connect-six'
  | 'dots-and-boxes'
  | 'mosaic'
  | 'solitaire'
  | 'hearts'
  | 'president'
  | 'go'
  | 'chess'
  | 'xiangqi'
  | 'shogi'
  | 'poker'
  | 'hanafuda'
  | 'backgammon'
  | 'bowling'
  | 'air-hockey'
  | 'carrom'
  | 'toy-tennis'
  | 'mini-soccer'
  | 'fishing'
  | 'shooting'
  | 'toy-boxing'
  | 'mini-bowling'
  | 'animal-chess'
  | 'junqi'

export interface GameMeta {
  id: GameId
  /** Roman numeral shown on the card (I, II, III, …) */
  numeral: string
  title: string
  description: string
  players: string
  status: 'ready' | 'coming-soon'
  badge?: 'AI' | 'NEW' | 'HOT'
}

export const GAMES: GameMeta[] = [
  {
    id: 'renju',
    numeral: 'I',
    title: '五子棋',
    description: '先连成五子者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'othello',
    numeral: 'II',
    title: '黑白棋',
    description: '落子翻转，多者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'chinese-checkers',
    numeral: 'III',
    title: '跳棋',
    description: '跳跃移动，最快到对角',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'blackjack',
    numeral: 'IV',
    title: '21 点',
    description: '点数接近 21 不爆',
    players: '1 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'uno',
    numeral: 'V',
    title: 'UNO',
    description: '率先出完手牌者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'darts',
    numeral: 'VI',
    title: '飞镖',
    description: '投掷飞镖，命中高分环',
    players: '1-2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'pool',
    numeral: 'VII',
    title: '桌球',
    description: '8 球制，击球入袋',
    players: '1-2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'domino',
    numeral: 'VIII',
    title: '多米诺',
    description: '拼接同点，先出完者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'mancala',
    numeral: 'IX',
    title: '播棋',
    description: '拾子播种，多者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'connect-six',
    numeral: 'X',
    title: '六子棋',
    description: '15×15 棋盘，连成 6 子胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'dots-and-boxes',
    numeral: 'XI',
    title: '点点连格',
    description: '画线围地，多者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'solitaire',
    numeral: 'XII',
    title: '克朗代克',
    description: '经典单人纸牌',
    players: '1 人',
    status: 'ready',
  },
  {
    id: 'hearts',
    numeral: 'XIII',
    title: '红心大战',
    description: '避免吃红心和 Q♠',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'president',
    numeral: 'XIV',
    title: '大富豪',
    description: '按大小出牌，先出完者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'chess',
    numeral: 'XV',
    title: '国际象棋',
    description: '经典 8×8 棋盘，64 格',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'go',
    numeral: 'XVI',
    title: '围棋',
    description: '9×9 棋盘，围地多者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'xiangqi',
    numeral: 'XVII',
    title: '中国象棋',
    description: '9×10 棋盘，吃帅获胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'shogi',
    numeral: 'XVIII',
    title: '将棋',
    description: '9×9 棋盘，吃王获胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'bowling',
    numeral: 'XIX',
    title: '保龄球',
    description: '10 瓶制，物理击瓶',
    players: '1 人',
    status: 'ready',
  },
  {
    id: 'air-hockey',
    numeral: 'XX',
    title: '空气曲棍球',
    description: '2 拍 1 冰球，物理对战',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'carrom',
    numeral: 'XXI',
    title: '卡罗姆',
    description: '弹指击子入袋，先 9 分者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'toy-tennis',
    numeral: 'XXII',
    title: '玩具网球',
    description: '2 拍 1 球，过网得分',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'mini-soccer',
    numeral: 'XXIII',
    title: '桌面足球',
    description: '3v3 物理足球对战',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'fishing',
    numeral: 'XXIV',
    title: '钓鱼',
    description: '限时 30s 钓鱼，触屏放收线',
    players: '1 人',
    status: 'ready',
  },
  {
    id: 'shooting',
    numeral: 'XXV',
    title: '射击',
    description: '30s 限时射击，准确率挑战',
    players: '1 人',
    status: 'ready',
  },
  {
    id: 'toy-boxing',
    numeral: 'XXVI',
    title: '玩具拳击',
    description: '1v1 点击对战，K.O. 决胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'mosaic',
    numeral: 'XXVII',
    title: '记忆翻牌',
    description: '轮番翻牌，配对得分',
    players: '2 人',
    status: 'ready',
  },
  {
    id: 'backgammon',
    numeral: 'XXVIII',
    title: '双陆棋',
    description: '15 棋子 + 骰子，率先 bear off 者胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'hanafuda',
    numeral: 'XXIX',
    title: '花札',
    description: '12 月花牌，配对捕获，役分比拼',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'poker',
    numeral: 'XXX',
    title: '德州扑克',
    description: '2 张手牌 + 5 张公共牌，押注比牌',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'mini-bowling',
    numeral: 'XXXI',
    title: '迷你保龄',
    description: '6 瓶 5 局，拖动瞄准击瓶',
    players: '1 人',
    status: 'ready',
  },
  {
    id: 'animal-chess',
    numeral: 'XXXII',
    title: '动物棋',
    description: '8 种动物按等级吃子，鼠可克象',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
  {
    id: 'junqi',
    numeral: 'XXXIII',
    title: '军棋',
    description: '司令 → 工兵 等级吃子，夺旗胜',
    players: '2 人',
    status: 'ready',
    badge: 'AI',
  },
]
