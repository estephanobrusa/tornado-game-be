import type { Player, Point, Trail } from '../types/index.js';

export default class ShapeDetector {
  /**
   * Checks if a point is inside a closed trail
   * @param player - Player whose position is being checked
   * @param closedTrail - Closed trail (polygon)
   */
  isPointInsideShape(player: Player, closedTrail: Trail): boolean {
    if (closedTrail.length < 3) return false;

    let inside = false;

    for (
      let i = 0, j = closedTrail.length - 1;
      i < closedTrail.length;
      j = i++
    ) {
      const xi = closedTrail[i].x;
      const yi = closedTrail[i].y;
      const xj = closedTrail[j].x;
      const yj = closedTrail[j].y;

      const intersects =
        yi > player.position.y !== yj > player.position.y &&
        player.position.x <
          ((xj - xi) * (player.position.y - yi)) / (yj - yi) + xi;

      if (intersects) inside = !inside;
    }

    return inside;
  }
}
