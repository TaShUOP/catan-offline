/**
 * ============================================================================
 * CATAN CLIENT APPLICATION
 * ============================================================================
 * 
 * Main React application for the Catan game client.
 * Handles:
 * - Socket.io connection management
 * - Game state management
 * - Session persistence (localStorage)
 * - Global notifications
 * - Keep-alive pings (for Render free tier)
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { io } from 'socket.io-client';
import Lobby from './components/Lobby';
import GameBoard from './components/GameBoard';
import PassScreen from './components/PassScreen';
import CompanionApp from './components/CompanionApp';
import './App.css';

// Server URL from environment variable, falls back to localhost for development
const DEFAULT_SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

// Keep server alive by pinging every 4 minutes (Render free tier spins down after 15 min)
const KEEP_ALIVE_INTERVAL = 4 * 60 * 1000;

function App() {
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================
  
  const [socket, setSocket] = useState(null);           // Socket.io connection (Online)
  const [serverUrl, setServerUrl] = useState(localStorage.getItem('catanServerUrl') || DEFAULT_SERVER_URL);
  const [connected, setConnected] = useState(false);     // Connection status
  const [gameState, setGameState] = useState(null);      // Current game state from server
  const [playerId, setPlayerId] = useState(null);        // This player's unique ID
  const [gameCode, setGameCode] = useState(null);        // Current game room code
  const [error, setError] = useState(null);              // Error messages for display
  const [chatMessages, setChatMessages] = useState([]);  // Chat message history
  const [notifications, setNotifications] = useState([]); // Toast notifications
  const [serverFull, setServerFull] = useState(false);   // Server capacity flag

  // Hotseat State
  const [isHotseat, setIsHotseat] = useState(false);
  const [hotseatSockets, setHotseatSockets] = useState([]);
  const [localIp, setLocalIp] = useState('');
  const [hash, setHash] = useState(window.location.hash);
  const [showPassScreen, setShowPassScreen] = useState(false);
  const [passToName, setPassToName] = useState('');
  
  const prevTurnRef = useRef(-1);
  const hotseatSocketMapRef = useRef({});

  // ============================================================================
  // NOTIFICATION HELPERS
  // ============================================================================
  
  const addNotification = useCallback((message) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  }, []);

  // ============================================================================
  // SOCKET CONNECTION & EVENT HANDLERS
  // ============================================================================
  
  const hotseatStatesRef = useRef({});

  const setupSocketListeners = useCallback((newSocket, isHotseatMode = false, isPrimarySocket = true) => {
    newSocket.on('gameState', (state) => {
      if (isHotseatMode) {
        hotseatStatesRef.current[state.myIndex] = state;
        
        // In hotseat, we want the UI to see the game through the eyes of the CURRENT player.
        const currentIdx = state.currentPlayerIndex;
        
        if (state.phase === 'playing' || state.phase === 'setup') {
          // Strictly use the current player's perspective during active gameplay
          if (state.myIndex === currentIdx) {
            setGameState(state);
          }
        } else {
          // In waiting or finished phases, just use the primary socket's state
          if (isPrimary) {
            setGameState(state);
          }
        }
      } else {
        setGameState(state);
      }
    });
    
    // Only the primary socket should trigger notifications and chat to prevent duplicates
    if (isPrimarySocket) {
      newSocket.on('playerJoined', ({ playerName }) => {
        addNotification(`${playerName} joined the game`);
      });
      
      newSocket.on('playerDisconnected', ({ playerName }) => {
        addNotification(`${playerName} disconnected`);
      });
      
      newSocket.on('playerReconnected', ({ playerName }) => {
        addNotification(`${playerName} reconnected`);
      });
      
      newSocket.on('gameStarted', () => {
        addNotification('Game started! Place your first settlement.');
      });
      
      newSocket.on('chatMessage', (msg) => {
        setChatMessages(prev => [...prev, msg]);
      });
      
      newSocket.on('tradeAccepted', ({ by }) => {
        addNotification('Trade completed!');
      });
      
      newSocket.on('tradeCancelled', () => {
        addNotification('Trade cancelled');
      });
    }
  }, [addNotification]);

  useEffect(() => {
    // Only connect the main socket if not in hotseat setup
    if (isHotseat) return;

    const newSocket = io(serverUrl);
    
    newSocket.on('connect', () => {
      console.log('Connected to server');
      setConnected(true);
      setServerFull(false);
      
      // Try to reconnect to existing game
      const savedGame = localStorage.getItem('catanGame');
      if (savedGame) {
        const { gameCode, playerId } = JSON.parse(savedGame);
        newSocket.emit('reconnect', { gameCode, playerId }, (response) => {
          if (response.success) {
            setGameCode(gameCode);
            setPlayerId(playerId);
            setGameState(response.gameState);
          } else {
            localStorage.removeItem('catanGame');
          }
        });
      }
    });
    
    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
      setConnected(false);
    });
    
    newSocket.on('serverFull', ({ message }) => {
      console.log('Server is full:', message);
      setServerFull(true);
      setConnected(false);
    });
    
    setupSocketListeners(newSocket);
    
    setSocket(newSocket);

    // Listen to hash changes for routing
    const handleHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', handleHashChange);

    // Fetch local IP for Companion App
    fetch(`${serverUrl}/api/network-info`)
      .then(res => res.json())
      .then(data => setLocalIp(data.localIp))
      .catch(console.error);
    
    return () => {
      newSocket.close();
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [serverUrl, isHotseat, setupSocketListeners]);

  // Handle hotseat turn transitions
  useEffect(() => {
    if (isHotseat && gameState && gameState.gamePhase === 'playing') {
      const currentIdx = gameState.currentPlayerIndex;
      if (prevTurnRef.current !== -1 && prevTurnRef.current !== currentIdx) {
        setPassToName(gameState.players[currentIdx].name);
        setShowPassScreen(true);
      }
      prevTurnRef.current = currentIdx;
    }
  }, [gameState, isHotseat]);

  // ============================================================================
  // KEEP-ALIVE PING (prevents Render free tier from sleeping)
  // ============================================================================
  
  useEffect(() => {
    const pingServer = async () => {
      try {
        await fetch(`${serverUrl}/ping`);
      } catch (err) {}
    };

    pingServer();
    const interval = setInterval(pingServer, KEEP_ALIVE_INTERVAL);
    return () => clearInterval(interval);
  }, [serverUrl]);



  // ============================================================================
  // GAME ACTIONS
  // ============================================================================
  
  const handleCreateGame = useCallback((playerName, isExtended = false, enableSpecialBuild = true, mapType = 'random', autoSetup = false) => {
    if (!socket) return;
    socket.emit('createGame', { playerName, isExtended, enableSpecialBuild, mapType, autoSetup }, (response) => {
      if (response.success) {
        setGameCode(response.gameCode);
        setPlayerId(response.playerId);
        setGameState(response.gameState);
        localStorage.setItem('catanGame', JSON.stringify({ gameCode: response.gameCode, playerId: response.playerId }));
      } else {
        setError(response.error);
      }
    });
  }, [socket]);

  const handleJoinGame = useCallback((code, playerName) => {
    if (!socket) return;
    socket.emit('joinGame', { gameCode: code, playerName }, (response) => {
      if (response.success) {
        setGameCode(response.gameCode);
        setPlayerId(response.playerId);
        setGameState(response.gameState);
        localStorage.setItem('catanGame', JSON.stringify({ gameCode: response.gameCode, playerId: response.playerId }));
      } else {
        setError(response.error);
      }
    });
  }, [socket]);

  const handleStartHotseat = useCallback(async (playerNames, isExtended, enableSpecialBuild, mapType = 'random', autoSetup = false) => {
    setIsHotseat(true);
    if (socket) socket.close(); // Close main socket
    
    // Create 1 socket per player
    const sockets = playerNames.map(() => io(serverUrl));
    setHotseatSockets(sockets);
    
    // Wait for all to connect
    await Promise.all(sockets.map(s => new Promise(res => {
      if (s.connected) res();
      else s.on('connect', res);
    })));
    
    // Setup listeners on all sockets so we receive their unique perspectives
    sockets.forEach((s, idx) => setupSocketListeners(s, true, idx === 0));
    
    sockets[0].emit('createGame', { playerName: playerNames[0], isExtended, enableSpecialBuild, mapType, autoSetup }, async (res) => {
      if (!res.success) return setError(res.error);
      
      const code = res.gameCode;
      setGameCode(code);
      setGameState(res.gameState);
      
      // Store the host's socket mapping
      hotseatSocketMapRef.current[res.playerId] = sockets[0];
      
      // Join remaining sockets sequentially
      for (let i = 1; i < sockets.length; i++) {
        await new Promise(resolve => {
          sockets[i].emit('joinGame', { gameCode: code, playerName: playerNames[i] }, (joinRes) => {
            if (joinRes.success) {
              hotseatSocketMapRef.current[joinRes.playerId] = sockets[i];
            }
            resolve();
          });
        });
      }
      
      // Automatically start the game once everyone has joined
      sockets[0].emit('startGame', () => {});
    });
  }, [serverUrl, socket, setupSocketListeners]);

  const handleLeaveGame = useCallback(() => {
    setGameState(null);
    setGameCode(null);
    setPlayerId(null);
    setChatMessages([]);
    setIsHotseat(false);
    setShowPassScreen(false);
    hotseatSockets.forEach(s => s.close());
    setHotseatSockets([]);
    hotseatSocketMapRef.current = {};
    localStorage.removeItem('catanGame');
    window.location.reload();
  }, [hotseatSockets]);

  // ============================================================================
  // RENDER
  // ============================================================================
  
  if (serverFull) {
    return (
      <div className="loading-screen server-full">
        <div className="loading-content">
          <h1>CATAN</h1>
          <div className="server-full-icon">🏰</div>
          <h2>Server at Capacity</h2>
          <p>Too many players are currently online!</p>
          <button className="retry-btn" onClick={() => window.location.reload()}>🔄 Try Again</button>
        </div>
      </div>
    );
  }

  if (hash === '#/companion') {
    return <CompanionApp />;
  }

  if (!gameState) {
    return (
      <Lobby 
        onCreateGame={handleCreateGame}
        onJoinGame={handleJoinGame}
        onStartHotseat={handleStartHotseat}
        error={error}
        setError={setError}
        serverUrl={serverUrl}
        setServerUrl={setServerUrl}
        connected={connected || isHotseat}
        localIp={localIp}
      />
    );
  }

  // Calculate active socket/player for hotseat
  let activeSocket = socket;
  let activePlayerId = playerId;
  
  if (isHotseat && gameState) {
    const currentIdx = gameState.currentPlayerIndex;
    
    // Fallback if game state doesn't have the player yet
    if (gameState.players && gameState.players[currentIdx]) {
      activePlayerId = gameState.players[currentIdx].id;
      // Use the mapped socket for this specific player ID to account for shuffled turn orders
      activeSocket = hotseatSocketMapRef.current[activePlayerId] || hotseatSockets[0];
    }
  }

  return (
    <div className="app-container">
      {showPassScreen && (
        <PassScreen 
          playerName={passToName} 
          onReady={() => setShowPassScreen(false)} 
        />
      )}
      <GameBoard 
        gameState={gameState} 
        socket={activeSocket}
        playerId={activePlayerId}
        gameCode={gameCode}
        isHotseat={isHotseat}
        chatMessages={chatMessages}
        onLeaveGame={handleLeaveGame}
        addNotification={addNotification}
      />
      
      {/* Toast Notifications */}
      {createPortal(
        <div className="notifications">
          {notifications.map(n => (
            <div key={n.id} className="notification fade-in">
              {n.message}
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

export default App;
