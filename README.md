# Tornado Game Backend

This project is a Node.js backend for a real-time multiplayer game where players draw trails with their mouse, and the system detects shapes and collisions. The backend uses Express and Socket.IO to manage game rooms, player states, and real-time communication.

## Project Logic

- **Rooms and Players:**
  - Players can join or create rooms. Each room supports up to 2 players.
  - The backend manages room creation, joining, and player removal.

- **Game Flow:**
  - Players move their mouse, sending position updates to the server.
  - The server broadcasts these updates to the other player in the room.
  - When a player completes a trail (close polygon), the server checks if the other player is inside the closed shape using a ray-casting algorithm.
  - If a player is inside the shape, their score is reduced.
  - The game ends when a player reaches 0 points, and the server announces the winner.

- **Technologies:**
  - TypeScript for type safety.
  - Express for HTTP API endpoints.
  - Socket.IO for real-time WebSocket communication.
  - Redis (optional) for scalable session or state management.

## Folder Structure

- `src/`
  - `server.ts`: Main server file, handles HTTP and WebSocket logic.
  - `rooms/RoomManager.ts`: Manages rooms, players, and game state.
  - `game/CollisionDetector.ts`: Contains the logic to detect if a player is inside a shape.
  - `game/ScoreManager.ts`: Handles scoring logic.
  - `types/`: TypeScript type definitions.

## How to Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. The server will run on `http://localhost:3001` by default.

## How to Collaborate

- Fork the repository and create a new branch for your feature or bugfix.
- Follow the existing code style and use TypeScript types.
- Write clear commit messages.
- If you add or change logic, update this README and add comments in English.
- Open a pull request describing your changes and why they are needed.
- For questions or suggestions, open an issue.

## Contributing Guidelines

- Keep all comments and documentation in English.
- Test your changes locally before submitting a PR.
- Use descriptive variable and function names.
- always use feature branches and PRs.

---

Feel free to contribute and help improve the Tornado Game Backend!
