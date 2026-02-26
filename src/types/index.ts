export interface RoomManagerResult {
  success: boolean;
  message?: string;
  room?: RoomPublicData | null;
}

export interface RoomManagerPlayerResult extends RoomManagerResult {
  player?: Player;
}

export interface RoomManagerRemoveResult extends RoomManagerResult {
  roomId?: string;
  room?: RoomPublicData | null;
}

export interface RoomManagerTrailResult extends RoomManagerResult {
  roomId?: string;
  playerNumber?: number;
  gameState?: Room['gameState'];
}
export interface Point {
  x: number;
  y: number;
  timestamp?: number;
}

export interface Trail extends Array<Point> {}

export interface Player {
  id: string;
  name: string;
  number: number;
  position: Point;
  trail: Trail;
  lastUpdate: number;
  score: number;
  color: string;
}

export interface Room {
  id: string;
  players: Player[];
  status: 'waiting' | 'playing' | 'finished';
  createdAt: number;
  gameStartedAt: number | null;
  maxPlayers: number;
  gameState: GameState;
}

export interface RoomPublicData {
  id: string;
  players: Array<Partial<Player>>;
  status: Room['status'];
  createdAt: number;
  gameStartedAt: number | null;
  maxPlayers: number;
  gameState: GameState;
}

export interface GameState {
  scores: Record<string, number>;
}

export interface ScoreConfig {
  initialScore: number;
  captureBasePoints: number;
}

export interface PlayerRanking {
  position: number;
  playerId: string;
  score: number;
}

export interface WinnerResult {
  winner: string | null;
  isTie: boolean;
  finalScores: Record<string, number>;
  rankings: PlayerRanking[];
}

export interface JoinedRoomEvent {
  numberPlayers: number;
  success: boolean;
  player: Player;
}

export interface PlayerJoinedEvent {
  player: Player;
  numberPlayers: number;
}

export interface PlayerPositionUpdateEvent {
  playerId: string;
  x: number;
  y: number;
  trail: Trail;
  color: string;
}
