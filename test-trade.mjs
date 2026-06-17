import { io } from 'socket.io-client';
const socket1 = io('http://localhost:3001');
const socket2 = io('http://localhost:3001');
let gameCode = '';
let s1Id = '';
let s2Id = '';

socket1.on('connect', () => {
  socket1.emit('createGame', { playerName: 'P1' }, (res) => {
    gameCode = res.gameCode;
    s1Id = res.playerId;
    socket2.emit('joinGame', { gameCode, playerName: 'P2' }, (res2) => {
      s2Id = res2.playerId;
      socket1.emit('startGame', () => {
         console.log('started');
      });
    });
  });
});

socket1.on('gameState', (state) => {
  if (state.phase === 'playing' && state.turnPhase === 'main') {
    console.log('main phase! testing trade...');
    socket1.emit('hotseatExecuteTrade', { targetPlayerId: s2Id, offer: { brick: 1 }, request: { wool: 1 } }, (res) => {
       console.log('trade result:', res);
       process.exit(0);
    });
  } else if (state.phase === 'playing') {
     console.log('in phase', state.turnPhase);
  }
});
