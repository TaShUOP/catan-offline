import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import './CompanionApp.css';

const RESOURCES = ['brick', 'lumber', 'wool', 'grain', 'ore'];
const RESOURCE_ICONS = {
  brick: '🧱',
  lumber: '🪵',
  wool: '🐑',
  grain: '🌾',
  ore: '⛏️'
};

const STORAGE_KEY = 'catanCompanionSession';
const EXPIRATION_MS = 5 * 60 * 60 * 1000; // 5 hours

function CompanionApp() {
  const [gameCode, setGameCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [gameState, setGameState] = useState(null);
  const [myPlayer, setMyPlayer] = useState(null);
  const [error, setError] = useState('');
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Connect to the same origin as the app
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('connect', () => {
      // Auto-login on connect if session exists
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const { code, name, timestamp } = JSON.parse(stored);
          if (Date.now() - timestamp < EXPIRATION_MS) {
            newSocket.emit('joinCompanion', { gameCode: code, playerName: name }, (response) => {
              if (response.success) {
                setGameCode(code);
                setPlayerName(name);
                setGameState(response.gameState);
              } else {
                setError('Session expired or game ended. Please log in again.');
                localStorage.removeItem(STORAGE_KEY);
              }
            });
          } else {
            localStorage.removeItem(STORAGE_KEY);
          }
        } catch (e) {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    });

    newSocket.on('gameState', (state) => {
      setGameState(state);
    });

    return () => newSocket.close();
  }, []);

  useEffect(() => {
    if (gameState && socket) {
      // The server will set myIndex to this companion's player index
      const me = gameState.players[gameState.myIndex];
      if (me) setMyPlayer(me);
    }
  }, [gameState, socket]);

  const handleConnect = (e) => {
    e.preventDefault();
    setError('');
    
    if (!gameCode || !playerName) {
      setError('Please enter Game Code and Name');
      return;
    }

    socket.emit('joinCompanion', { gameCode, playerName }, (response) => {
      if (!response.success) {
        setError(response.error);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          code: gameCode.toUpperCase(),
          name: playerName,
          timestamp: Date.now()
        }));
        setGameState(response.gameState);
      }
    });
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setGameState(null);
    setMyPlayer(null);
    setGameCode('');
    setPlayerName('');
    setError('');
  };

  if (!gameState) {
    return (
      <div className="companion-container">
        <div className="companion-login">
          <h1>📱 Companion App</h1>
          <p>Secretly view your hand on your phone during Hotseat games!</p>
          
          <form onSubmit={handleConnect}>
            <div className="form-group">
              <label>Game Code:</label>
              <input 
                type="text" 
                value={gameCode} 
                onChange={e => setGameCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="e.g. ABCDEF"
              />
            </div>
            
            <div className="form-group">
              <label>Your exact Name:</label>
              <input 
                type="text" 
                value={playerName} 
                onChange={e => setPlayerName(e.target.value)}
                placeholder="e.g. Alice"
              />
            </div>
            
            {error && <div className="error-message">{error}</div>}
            
            <button type="submit" className="connect-btn">Connect</button>
          </form>
        </div>
      </div>
    );
  }

  if (!myPlayer) return <div className="companion-container">Loading...</div>;

  return (
    <div className="companion-container">
      <div className="companion-dashboard">
        <div className="companion-header">
          <h2>{myPlayer.name}'s Secret Hand</h2>
          <div className="header-right">
            <div className="points-badge">⭐ {myPlayer.victoryPoints} VP</div>
            <button onClick={handleLogout} className="logout-btn">Log Out</button>
          </div>
        </div>
        
        <div className="companion-section">
          <h3>Resources ({Object.values(myPlayer.resources).reduce((a,b)=>a+b, 0)})</h3>
          <div className="companion-resource-grid">
            {RESOURCES.map(res => (
              <div key={res} className={`comp-res-card ${res}`}>
                <div className="comp-res-icon">{RESOURCE_ICONS[res]}</div>
                <div className="comp-res-count">{myPlayer.resources[res]}</div>
                <div className="comp-res-name">{res}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="companion-section">
          <h3>Dev Cards ({myPlayer.developmentCards.length})</h3>
          {myPlayer.developmentCards.length === 0 ? (
            <p className="empty-text">No development cards</p>
          ) : (
            <div className="comp-dev-list">
              {myPlayer.developmentCards.map((card, i) => (
                <div key={i} className={`comp-dev-card ${card.type}`}>
                  <span className="dev-icon">
                    {card.type === 'knight' && '⚔️'}
                    {card.type === 'victoryPoint' && '🏛️'}
                    {card.type === 'roadBuilding' && '🛣️'}
                    {card.type === 'yearOfPlenty' && '🎁'}
                    {card.type === 'monopoly' && '🧲'}
                  </span>
                  <span className="dev-name">
                    {card.type === 'victoryPoint' ? 'Victory Point' : 
                     card.type === 'roadBuilding' ? 'Road Building' : 
                     card.type === 'yearOfPlenty' ? 'Year of Plenty' : 
                     card.type.charAt(0).toUpperCase() + card.type.slice(1)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CompanionApp;
