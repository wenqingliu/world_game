export interface Player {
  id: string
  name: string
  color: number
}

export class TurnManager {
  private players: Player[]
  private currentIndex = 0

  constructor(players: Player[]) {
    if (players.length < 1) {
      throw new Error('TurnManager requires at least 1 player')
    }
    this.players = players
  }

  current(): Player {
    return this.players[this.currentIndex]!
  }

  next(): Player {
    this.currentIndex = (this.currentIndex + 1) % this.players.length
    return this.current()
  }

  reset() {
    this.currentIndex = 0
  }

  all(): Player[] {
    return this.players
  }
}
