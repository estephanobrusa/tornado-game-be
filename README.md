# Mouse Trail Game Backend

Un backend WebSocket para un juego multijugador donde los jugadores crean figuras cerradas para capturar a sus oponentes.

## Características

- **WebSocket en tiempo real** usando Socket.IO
- **Salas de juego** con máximo 2 jugadores
- **Detección de figuras cerradas** usando algoritmos geométricos
- **Detección de colisiones** con ray casting para determinar si un jugador está dentro de una figura
- **Sistema de puntuación** dinámico con bonificaciones
- **Gestión de estado de juego** completa

## Instalación y Ejecución

### Requisitos

- Node.js 16 o superior
- npm

### Configuración

```bash
# Instalar dependencias
npm install

# Ejecutar en modo desarrollo (con auto-reload)
npm run dev

# Ejecutar en modo producción
npm start
```

El servidor se ejecutará en `http://localhost:3001`

## Estructura del Proyecto

```
mouse-trail-be/
├── server.js                 # Servidor principal
├── src/
│   ├── rooms/
│   │   └── RoomManager.js    # Gestión de salas y jugadores
│   └── game/
│       ├── ShapeDetector.js  # Detección de figuras cerradas
│       ├── CollisionDetector.js # Detección de colisiones
│       └── ScoreManager.js   # Sistema de puntuación
└── package.json
```

## API WebSocket

### Eventos del Cliente al Servidor

#### `joinRoom`

Unirse a una sala de juego.

```javascript
socket.emit('joinRoom', {
  playerName: 'NombreJugador',
  roomId: 'optional-room-id', // Opcional, si no se proporciona se busca/crea una sala
});
```

#### `updatePosition`

Actualizar la posición del mouse/trail en tiempo real.

```javascript
socket.emit('updatePosition', {
  x: 100,
  y: 200,
  timestamp: Date.now(),
});
```

#### `trailComplete`

Enviar el trail completo cuando el jugador suelta el mouse.

```javascript
socket.emit('trailComplete', {
  trail: [
    { x: 100, y: 100, timestamp: 1234567890 },
    { x: 110, y: 105, timestamp: 1234567891 },
    // ... más puntos
  ],
});
```

#### `getRoomState`

Obtener el estado actual de la sala.

```javascript
socket.emit('getRoomState');
```

### Eventos del Servidor al Cliente

#### `joinedRoom`

Confirmación de unión exitosa a una sala.

```javascript
socket.on('joinedRoom', data => {
  // data: { success: true, roomId: string, playerId: string, playerNumber: number, room: object }
});
```

#### `playerJoined`

Notificación cuando otro jugador se une.

```javascript
socket.on('playerJoined', data => {
  // data: { playerId: string, playerName: string, playerNumber: number, room: object }
});
```

#### `playerPositionUpdate`

Actualización de posición de otros jugadores.

```javascript
socket.on('playerPositionUpdate', data => {
  // data: { playerId: string, x: number, y: number, timestamp: number, playerNumber: number }
});
```

#### `trailCompleted`

Trail completado por un jugador.

```javascript
socket.on('trailCompleted', data => {
  // data: { playerId: string, playerNumber: number, trail: array, isClosed: boolean, capturedPlayers: array, gameState: object }
});
```

#### `scoreUpdate`

Actualización de puntajes después de una captura.

```javascript
socket.on('scoreUpdate', data => {
  // data: { scores: object, capture: { capturer: string, captured: array } }
});
```

#### `playerLeft`

Notificación cuando un jugador se desconecta.

```javascript
socket.on('playerLeft', data => {
  // data: { playerId: string, room: object }
});
```

#### `roomState`

Estado actual de la sala.

```javascript
socket.on('roomState', data => {
  // data: { room: object, playerId: string }
});
```

### Eventos de Error

#### `joinRoomError`

Error al unirse a una sala.

```javascript
socket.on('joinRoomError', data => {
  // data: { message: string }
});
```

## API REST

### `GET /`

Información básica del servidor y estadísticas.

### `GET /stats`

Estadísticas detalladas de salas activas y jugadores.

## Algoritmos Implementados

### Detección de Figuras Cerradas (`ShapeDetector`)

- **Simplificación de trail**: Algoritmo Douglas-Peucker para reducir ruido
- **Verificación de clausura**: Distancia entre punto inicial y final
- **Validación de área**: Fórmula del shoelace para calcular área mínima
- **Auto-intersecciones**: Detección de intersecciones excesivas

### Detección de Colisiones (`CollisionDetector`)

- **Point-in-polygon**: Algoritmo ray casting
- **Winding number**: Alternativa más precisa para formas complejas
- **Intersección de polígonos**: Verificación de superposición entre figuras
- **Distancia a bordes**: Detección de proximidad a los límites

### Sistema de Puntuación (`ScoreManager`)

- **Puntos base**: Por captura exitosa y penalización por ser capturado
- **Bonificaciones**:
  - Área de la figura creada
  - Tiempo de captura rápida
  - Figuras "perfectas" (grandes y limpias)
  - Capturas consecutivas
- **Penalizaciones escaladas**: Mayor penalización por capturas repetidas

## Configuración

### Variables de Entorno

```bash
PORT=3001  # Puerto del servidor (default: 3001)
```

### Configuración de Juego

La configuración del sistema de puntuación y detección se puede ajustar en los archivos:

- `ShapeDetector.js`: Tolerancias de clausura, área mínima, etc.
- `CollisionDetector.js`: Márgenes de detección
- `ScoreManager.js`: Puntos base, bonificaciones, penalizaciones

## Ejemplo de Uso

```javascript
// Conectar al servidor WebSocket
const socket = io('http://localhost:3001');

// Unirse a una sala
socket.emit('joinRoom', {
  playerName: 'Jugador1',
});

// Escuchar confirmación
socket.on('joinedRoom', data => {
  console.log('Unido a sala:', data.roomId);
});

// Enviar posición del mouse
let trail = [];
canvas.addEventListener('mousemove', e => {
  const point = { x: e.clientX, y: e.clientY, timestamp: Date.now() };
  trail.push(point);

  socket.emit('updatePosition', point);
});

// Enviar trail completo
canvas.addEventListener('mouseup', () => {
  socket.emit('trailComplete', { trail });
  trail = [];
});

// Escuchar eventos del juego
socket.on('trailCompleted', data => {
  if (data.isClosed && data.capturedPlayers.length > 0) {
    console.log('¡Captura exitosa!', data.capturedPlayers);
  }
});

socket.on('scoreUpdate', data => {
  console.log('Puntajes actualizados:', data.scores);
});
```

## Desarrollo

### Estructura de Datos

#### Objeto Room

```javascript
{
  id: string,
  players: [
    {
      id: string,
      name: string,
      number: number,
      position: { x: number, y: number },
      trail: [{ x: number, y: number, timestamp: number }],
      score: number
    }
  ],
  status: 'waiting' | 'playing' | 'finished',
  gameState: {
    scores: { playerId: number },
    completedTrails: [],
    activeShapes: []
  }
}
```

#### Trail Point

```javascript
{
  x: number,        // Coordenada X
  y: number,        // Coordenada Y
  timestamp: number // Timestamp en milisegundos
}
```

## Licencia

ISC
# tornado-game-be
