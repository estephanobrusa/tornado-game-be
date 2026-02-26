import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import RoomManager from './rooms/RoomManager.js';
import type {
  JoinedRoomEvent,
  PlayerJoinedEvent,
  PlayerPositionUpdateEvent,
  Trail,
} from './types/index.js';
import ScoreManager from './game/ScoreManager.js';

const app = express();
const server = createServer(app);

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST'],
  })
);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager();

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    message: 'Mouse Trail Game Backend',
    status: 'running',
    activeRooms: roomManager.getActiveRoomsCount(),
    totalPlayers: roomManager.getTotalPlayersCount(),
  });
});

app.get('/stats', (req, res) => {
  res.json({
    activeRooms: roomManager.getActiveRoomsCount(),
    totalPlayers: roomManager.getTotalPlayersCount(),
    rooms: roomManager.getAllRoomsInfo(),
  });
});

io.on('connection', socket => {
  console.log(`User connected: ${socket.id}`);

  socket.onAny((event, ...args) => {
    console.log(`[SOCKET EVENT] ${event}`);
  });

  socket.on('joinRoom', (data: { playerName: string; roomId?: string }) => {
    try {
      const { playerName, roomId } = data;
      console.log(`[JOIN ROOM] playerName: ${playerName}, roomId: ${roomId}`);

      const result = roomManager.joinRoom(
        socket.id,
        playerName,
        roomId || null
      );

      console.log(`[JOIN ROOM RESULT]`, result);

      if (result.success && result.room?.id) {
        socket.join(result.room?.id);

        socket.emit('joinedRoom', {
          numberPlayers: result.room.players.length,
          success: true,
          player: result.player,
        } as JoinedRoomEvent);

        const roomResult = roomManager.getPlayerRoom(socket.id);

        if (roomResult.success && roomResult.room?.id) {
          socket.to(roomResult.room.id).emit('playerJoined', {
            player: result.player,
            numberPlayers: result.room.players.length,
          } as PlayerJoinedEvent);
        }

        console.log(
          `Player ${playerName} (${socket.id}) joined room ${result.room.id}`
        );
      } else {
        socket.emit('joinRoomError', { message: result.message });
      }
    } catch (error) {
      console.error('Error joining room:', error);
      socket.emit('joinRoomError', { message: 'Internal server error' });
    }
  });

  socket.on(
    'updatePosition',
    (data: {
      x: number;
      y: number;
      timestamp?: number;
      trail: Trail;
      id: string;
    }) => {
      try {
        const { x, y, timestamp, trail, id } = data;

        const result = roomManager.updatePlayerPosition(
          data.id,
          x,
          y,
          timestamp
        );

        if (result.success) {
          const roomResult = roomManager.getPlayerRoom(socket.id);

          if (roomResult.success && roomResult.room?.id) {
            socket.to(roomResult.room.id).emit('playerPositionUpdate', {
              playerId: socket.id,
              x,
              y,
              trail: trail,
              color: result.player?.color,
            } as PlayerPositionUpdateEvent);
          }
        }
      } catch (error) {
        console.error('Error updating position:', error);
      }
    }
  );

  socket.on('trailComplete', (data: { trail: Trail }) => {
    try {
      const { trail } = data;

      const result = roomManager.processTrailComplete(socket.id, trail);

      if (result.success) {
        io.emit('scoreUpdate', {
          scores: result?.gameState?.scores,
        });

        const scores = result?.gameState?.scores || {};

        const playersWithZero = Object.entries(scores).filter(
          ([_, score]) => score <= 0
        );

        if (playersWithZero.length > 0) {
          const winnerResult = ScoreManager.determineWinner(scores);

          if (winnerResult) {
            io.emit('gameOver', winnerResult);
          }
        }
      }
    } catch (error) {
      console.error('Error processing completed trail:', error);
    }
  });

  socket.on('disconnect', () => {
    try {
      const result = roomManager.removePlayer(socket.id);

      if (result.success && result.roomId) {
        socket.to(result.roomId).emit('playerLeft', {
          playerId: socket.id,
          room: result.room,
        });

        console.log(
          `Player ${socket.id} disconnected from room ${result.roomId}`
        );
      }
    } catch (error) {
      console.error('Error disconnecting player:', error);
    }

    console.log(`User disconnected: ${socket.id}`);
  });

  socket.on('getRoomState', () => {
    try {
      const result = roomManager.getPlayerRoom(socket.id);

      if (result.success) {
        socket.emit('roomState', {
          room: result.room,
          playerId: socket.id,
        });
      }
    } catch (error) {
      console.error('Error getting room state:', error);
    }
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}`);
});

export { app, server, io };
