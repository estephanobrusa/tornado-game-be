import CollisionDetector from '../game/CollisionDetector.js';
import ScoreManager from '../game/ScoreManager.js';
import type {
  Room,
  Player,
  Trail,
  Point,
  RoomPublicData,
  RoomManagerResult,
  RoomManagerPlayerResult,
  RoomManagerRemoveResult,
  RoomManagerTrailResult,
} from '../types/index.js';

export default class RoomManager {
  private readonly rooms: Map<string, Room>;
  private readonly playerRooms: Map<string, string>; // playerId -> roomId
  private readonly collisionDetector: CollisionDetector;
  private readonly scoreManager: ScoreManager;

  constructor() {
    this.rooms = new Map();
    this.playerRooms = new Map();
    this.collisionDetector = new CollisionDetector();
    this.scoreManager = new ScoreManager();
  }

  joinRoom(
    playerId: string,
    playerName: string,
    requestedRoomId: string | null = null
  ): RoomManagerPlayerResult {
    try {
      let roomId: string;
      let room: Room;

      if (requestedRoomId && this.rooms.has(requestedRoomId)) {
        // Try to join specific room
        room = this.rooms.get(requestedRoomId)!;
        if (room.players.length >= 2) {
          return { success: false, message: 'Room is full' };
        }
        roomId = requestedRoomId;
      } else if (requestedRoomId && !this.rooms.has(requestedRoomId)) {
        // Create new room with specified ID
        roomId = requestedRoomId;
        room = this.createRoom(roomId);
      } else {
        return { success: false, message: 'Room does not exist' };
      }

      // Add player to the room
      const playerNumber = room.players.length + 1;

      const player: Player = {
        id: playerId,
        name: playerName,
        number: playerNumber,
        position: { x: 0, y: 0 },
        trail: [],
        lastUpdate: Date.now(),
        score: this.scoreManager.getInitialScore(),
        color: this.generatePlayerColor(playerId),
      };

      room.players.push(player);
      room.gameState.scores[playerId] = this.scoreManager.getInitialScore();

      this.playerRooms.set(playerId, roomId);

      // If room now has 2 players, start the game
      if (room.players.length === 2) {
        room.status = 'playing';
        room.gameStartedAt = Date.now();
      }

      return {
        success: true,
        player,
        room: this.getRoomPublicData(room),
      };
    } catch (error) {
      console.error('Error in joinRoom:', error);
      return { success: false, message: 'Internal server error' };
    }
  }

  generatePlayerColor = (playerId: string): string => {
    const hash = playerId
      .split('')
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);

    const hue = (hash * 137.5) % 360;

    // High saturation and lightness for neon effect
    const saturation = 100;
    const lightness = 60;
    const neonGlow = 70; // More "electric" effect

    // Alternate between two lightness values for variety
    const l = hash % 2 === 0 ? lightness : neonGlow;

    return `hsl(${hue}, ${saturation}%, ${l}%)`;
  };

  // Create a new room
  private createRoom(roomId: string): Room {
    const room: Room = {
      id: roomId,
      players: [],
      status: 'waiting', // 'waiting', 'playing', 'finished'
      createdAt: Date.now(),
      gameStartedAt: null,
      maxPlayers: 2,
      gameState: {
        scores: {},
      },
    };

    this.rooms.set(roomId, room);
    return room;
  }

  // Remove player from room
  removePlayer(playerId: string): RoomManagerRemoveResult {
    try {
      const roomId = this.playerRooms.get(playerId);
      if (!roomId) {
        return {
          success: false,
          message: 'Player not found in any room',
        };
      }

      const room = this.rooms.get(roomId);
      if (!room) {
        this.playerRooms.delete(playerId);
        return { success: false, message: 'Room not found' };
      }

      // Remove player from room
      room.players = room.players.filter(player => player.id !== playerId);
      this.playerRooms.delete(playerId);

      // If room becomes empty, delete it
      if (room.players.length === 0) {
        this.rooms.delete(roomId);
        return { success: true, roomId, room: null };
      }

      // If one player remains, set status to waiting
      if (room.players.length === 1) {
        room.status = 'waiting';
        room.gameStartedAt = null;
      }

      return { success: true, roomId, room: this.getRoomPublicData(room) };
    } catch (error) {
      console.error('Error in removePlayer:', error);
      return { success: false, message: 'Internal server error' };
    }
  }

  // Update player position
  updatePlayerPosition(
    playerId: string,
    x: number,
    y: number,
    timestamp?: number
  ): RoomManagerPlayerResult {
    try {
      const roomId = this.playerRooms.get(playerId);
      if (!roomId) {
        return { success: false, message: 'Player not found' };
      }

      const room = this.rooms.get(roomId);
      if (!room) {
        return { success: false, message: 'Room not found' };
      }

      const player = room.players.find(p => p.id === playerId);

      if (!player) {
        return { success: false, message: 'Player not found in room' };
      }

      // Update position
      player.position = { x, y };
      player.lastUpdate = timestamp || Date.now();

      // Add point to trail if active
      const point: Point = { x, y, timestamp: player.lastUpdate };
      player?.trail?.push(point);

      return {
        success: true,
        player,
      };
    } catch (error) {
      console.error('Error in updatePlayerPosition:', error);
      return { success: false, message: 'Internal server error' };
    }
  }

  processTrailComplete(playerId: string, trail: Trail): RoomManagerTrailResult {
    try {
      const roomId = this.playerRooms.get(playerId);
      if (!roomId) {
        return { success: false, message: 'Player not found' };
      }

      const room = this.rooms.get(roomId);
      if (!room) {
        return { success: false, message: 'Room not found' };
      }

      const player = room.players.find(p => p.id === playerId);

      if (!player) {
        return { success: false, message: 'Player not found in room' };
      }

      const otherPlayers = room.players.filter(p => p.id !== playerId);

      const newScore = otherPlayers
        .map(otherPlayer => {
          const isOtherPlayerInsideShape =
            this.collisionDetector.isPointInsideShape(otherPlayer, trail);

          if (isOtherPlayerInsideShape) {
            return this.scoreManager.removePlayerPoints(
              room.gameState.scores,
              otherPlayer.id,
              this.scoreManager.getScoreConfig().captureBasePoints
            );
          }
          return null;
        })
        .filter(scoreUpdate => scoreUpdate !== null);

      if (newScore.length === 0) {
        return {
          success: false,
          message: 'There are no players inside the shape',
        };
      }

      room.gameState.scores = {
        ...room.gameState.scores,
        ...Object.assign({}, ...newScore),
      };

      return {
        success: true,
        gameState: room.gameState,
      };
    } catch (error) {
      console.error('Error in processTrailComplete:', error);
      return { success: false, message: 'Internal server error' };
    }
  }

  getPlayerRoom(playerId: string): RoomManagerResult {
    try {
      const roomId = this.playerRooms.get(playerId);
      if (!roomId) {
        return { success: false, message: 'Player not found' };
      }

      const room = this.rooms.get(roomId);
      if (!room) {
        return { success: false, message: 'Room not found' };
      }

      return { success: true, room: this.getRoomPublicData(room) };
    } catch (error) {
      console.error('Error in getPlayerRoom:', error);
      return { success: false, message: 'Internal server error' };
    }
  }

  getRoomPublicData(room: Room): RoomPublicData {
    return {
      id: room.id,
      players: room.players.map(p => ({
        id: p.id,
        name: p.name,
        number: p.number,
        position: p.position,
        score: p.score,
        lastUpdate: p.lastUpdate,
      })),
      status: room.status,
      createdAt: room.createdAt,
      gameStartedAt: room.gameStartedAt,
      maxPlayers: room.maxPlayers,
      gameState: {
        scores: room.gameState.scores,
      },
    };
  }

  getActiveRoomsCount(): number {
    return this.rooms.size;
  }

  getTotalPlayersCount(): number {
    let total = 0;
    for (const room of this.rooms.values()) {
      total += room.players.length;
    }
    return total;
  }

  getAllRoomsInfo(): RoomPublicData[] {
    const roomsInfo: RoomPublicData[] = [];
    for (const room of this.rooms.values()) {
      roomsInfo.push(this.getRoomPublicData(room));
    }
    return roomsInfo;
  }
}
