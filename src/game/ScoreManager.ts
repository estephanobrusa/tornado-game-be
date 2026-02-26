import type { ScoreConfig, WinnerResult } from '../types/index.js';

export default class ScoreManager {
  private readonly config: ScoreConfig;

  constructor() {
    //
    this.config = {
      initialScore: 10000, // Puntos iniciales por jugador
      captureBasePoints: 10, // Puntos base por captura
    };
  }

  /**
   *
   */
  getInitialScore(): number {
    return this.config.initialScore;
  }

  /**
   *
   */
  removePlayerPoints(
    scores: Record<string, number>,
    playerId: string,
    pointsToRemove: number
  ): Record<string, number> {
    const updatedScores = { ...scores };

    if (updatedScores[playerId] !== undefined) {
      const currentScore = updatedScores[playerId];
      updatedScores[playerId] = Math.max(0, currentScore - pointsToRemove);
    }

    return updatedScores;
  }

  /**
   *
   */
  static determineWinner(scores: Record<string, number>): WinnerResult | null {
    try {
      const playerIds = Object.keys(scores);
      if (playerIds.length === 0) {
        return null;
      }

      // Encontrar el jugador con mayor puntaje
      const sortedPlayers = playerIds.sort((a, b) => scores[b] - scores[a]);
      const winner = sortedPlayers[0];
      const winnerScore = scores[winner];

      // Verificar si hay empate
      const isTie =
        sortedPlayers.length > 1 && scores[sortedPlayers[1]] === winnerScore;

      const result: WinnerResult = {
        winner: isTie ? null : winner,
        isTie,
        finalScores: scores,
        rankings: sortedPlayers.map((playerId, index) => ({
          position: index + 1,
          playerId,
          score: scores[playerId],
        })),
      };

      return result;
    } catch (error) {
      console.error('Error in determineWinner:', error);
      return null;
    }
  }

  /**
   *
   */
  getScoreConfig(): ScoreConfig {
    return { ...this.config };
  }

  /**
   *
   */
  updateScoreConfig(newConfig: Partial<ScoreConfig>): void {
    Object.assign(this.config, newConfig);
  }
}
