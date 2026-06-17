import { useState, useEffect } from 'react';
import RulesModal from './RulesModal';
import { QRCodeSVG } from 'qrcode.react';
import './Lobby.css';

function Lobby({ onCreateGame, onJoinGame, onStartHotseat, error, setError, serverUrl, setServerUrl, connected, localIp }) {
  const [mode, setMode] = useState(null); // null, 'create', 'join', 'offline'
  const [playerName, setPlayerName] = useState('');
  const [gameCode, setGameCode] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [tempUrl, setTempUrl] = useState('');
  const [isExtended, setIsExtended] = useState(false);
  const [enableSpecialBuild, setEnableSpecialBuild] = useState(true);
  const [mapType, setMapType] = useState('standard');
  const [autoSetup, setAutoSetup] = useState(true);
  const [hotseatPlayers, setHotseatPlayers] = useState([{name: 'Player 1'}, {name: 'Player 2'}, {name: 'Player 3'}, {name: 'Player 4'}]);

  const updateHotseatPlayer = (index, value) => {
    const newPlayers = [...hotseatPlayers];
    newPlayers[index].name = value;
    setHotseatPlayers(newPlayers);
  };

  const changePlayerCount = (delta) => {
    const maxPlayers = isExtended ? 8 : 4;
    if (delta > 0 && hotseatPlayers.length < maxPlayers) {
      setHotseatPlayers([...hotseatPlayers, {name: `Player ${hotseatPlayers.length + 1}`}]);
    } else if (delta < 0 && hotseatPlayers.length > 2) {
      setHotseatPlayers(hotseatPlayers.slice(0, -1));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (mode === 'create') {
      if (!playerName.trim()) return setError('Please enter your name');
      onCreateGame(playerName.trim(), isExtended, enableSpecialBuild, mapType, autoSetup);
    } else if (mode === 'join') {
      if (!playerName.trim()) return setError('Please enter your name');
      if (!gameCode.trim()) return setError('Please enter a game code');
      onJoinGame(gameCode.trim().toUpperCase(), playerName.trim());
    } else if (mode === 'offline') {
      const validNames = hotseatPlayers.filter(p => p.name.trim() !== '');
      if (validNames.length !== hotseatPlayers.length) {
        return setError('All players must have a name');
      }
      // Pass the array of names up to App.jsx
      onStartHotseat(hotseatPlayers.map(p => p.name.trim()), isExtended, enableSpecialBuild, mapType, autoSetup);
    }
  };

  return (
    <div className="lobby">
      <div className="lobby-bg"></div>
      
      {/* Animated sun rays */}
      <div className="sun-rays"></div>
      
      {/* Floating clouds */}
      <div className="cloud cloud-1"></div>
      <div className="cloud cloud-2"></div>
      <div className="cloud cloud-3"></div>
      <div className="cloud cloud-4"></div>
      
      {/* Birds */}
      <div className="birds birds-1">
        <svg width="30" height="12" viewBox="0 0 30 12"><path d="M0 6 Q7 0 15 6 Q23 0 30 6" stroke="rgba(0,0,0,0.3)" strokeWidth="1.5" fill="none"/></svg>
      </div>
      <div className="birds birds-2">
        <svg width="20" height="8" viewBox="0 0 20 8"><path d="M0 4 Q5 0 10 4 Q15 0 20 4" stroke="rgba(0,0,0,0.2)" strokeWidth="1" fill="none"/></svg>
      </div>
      <div className="birds birds-3">
        <svg width="25" height="10" viewBox="0 0 25 10"><path d="M0 5 Q6 0 12 5 Q19 0 25 5" stroke="rgba(0,0,0,0.25)" strokeWidth="1.2" fill="none"/></svg>
      </div>
      
      {/* Rules Button */}
      <button 
        className="rules-btn"
        onClick={() => setShowRules(true)}
      >
        📜 Rules
      </button>


      <div className="lobby-content">
        <div className="lobby-header">
          <h1>CATAN</h1>
          <p className="subtitle">Play Online or Offline</p>
        </div>

        {mode === null ? (
          <div className="lobby-menu fade-in">
            <button 
              className="menu-btn create-btn"
              onClick={() => setMode('offline')}
              disabled={!connected}
            >
              <span className="btn-icon">👥</span>
              {connected ? 'Offline Hotseat' : 'Connecting...'}
            </button>

            <button 
              className="menu-btn create-btn"
              onClick={() => setMode('create')}
              disabled={!connected}
            >
              <span className="btn-icon">🏝️</span>
              {connected ? 'Create Online Game' : 'Connecting...'}
            </button>
            
            <button 
              className="menu-btn join-btn"
              onClick={() => setMode('join')}
              disabled={!connected}
            >
              <span className="btn-icon">🚢</span>
              {connected ? 'Join Online Game' : 'Connecting...'}
            </button>

            <button 
              className="menu-btn settings-main-btn"
              onClick={() => {
                setTempUrl(serverUrl || '');
                setShowSettings(true);
              }}
            >
              <span className="btn-icon">⚙️</span>
              Server Settings
            </button>
          </div>
        ) : (
          <form className="lobby-form fade-in" onSubmit={handleSubmit}>
            <button 
              type="button" 
              className="back-btn"
              onClick={() => { setMode(null); setError(null); }}
            >
              ← Back
            </button>
            
            <h2>{mode === 'create' ? 'Create Online Game' : mode === 'join' ? 'Join Online Game' : 'Offline Hotseat'}</h2>
            
            {mode !== 'offline' && (
              <div className="form-group">
                <label htmlFor="playerName">Your Name</label>
                <input
                  id="playerName"
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={20}
                  autoFocus
                />
              </div>
            )}

            {(mode === 'create' || mode === 'offline') && (
              <>
                <div className="form-group game-mode-group">
                  <label>Game Mode</label>
                  <div className="game-mode-options">
                    <button
                      type="button"
                      className={`mode-option ${!isExtended ? 'active' : ''}`}
                      onClick={() => {
                        setIsExtended(false);
                        if (mode === 'offline' && hotseatPlayers.length > 4) {
                          setHotseatPlayers(hotseatPlayers.slice(0, 4));
                        }
                      }}
                    >
                      <span className="mode-icon">🎲</span>
                      <span className="mode-label">Standard</span>
                      <span className="mode-desc">2-4 Players</span>
                    </button>
                    <button
                      type="button"
                      className={`mode-option ${isExtended ? 'active' : ''}`}
                      onClick={() => setIsExtended(true)}
                    >
                      <span className="mode-icon">👥</span>
                      <span className="mode-label">Extended</span>
                      <span className="mode-desc">5-8 Players</span>
                    </button>
                  </div>
                </div>
                
                {/* Special Building Phase option - only for extended mode */}
                {isExtended && (
                  <div className="form-group special-build-option">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={enableSpecialBuild}
                        onChange={(e) => setEnableSpecialBuild(e.target.checked)}
                      />
                      <span className="checkbox-text">
                        <span className="checkbox-title">🏗️ Special Building Phase</span>
                        <span className="checkbox-desc">Allow all players to build after each turn</span>
                      </span>
                    </label>
                  </div>
                )}

                <div className="form-group game-mode-group">
                  <label>Map Type</label>
                  <div className="game-mode-options">
                    <button
                      type="button"
                      className={`mode-option ${mapType === 'standard' ? 'active' : ''}`}
                      onClick={() => setMapType('standard')}
                    >
                      <span className="mode-icon">🗺️</span>
                      <span className="mode-label">Standard</span>
                      <span className="mode-desc">Beginner Setup</span>
                    </button>
                    <button
                      type="button"
                      className={`mode-option ${mapType === 'random' ? 'active' : ''}`}
                      onClick={() => setMapType('random')}
                    >
                      <span className="mode-icon">🎲</span>
                      <span className="mode-label">Random</span>
                      <span className="mode-desc">Shuffled Map</span>
                    </button>
                  </div>
                </div>

                <div className="form-group special-build-option">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={autoSetup}
                      onChange={(e) => setAutoSetup(e.target.checked)}
                    />
                    <span className="checkbox-text">
                      <span className="checkbox-title">⚡ Quick Start (Auto-Setup)</span>
                      <span className="checkbox-desc">Automatically place starting settlements and roads</span>
                    </span>
                  </label>
                </div>
              </>
            )}

            {mode === 'offline' && (
              <div className="form-group hotseat-players">
                <label>Players ({hotseatPlayers.length}/{isExtended ? 8 : 4})</label>
                <div className="player-count-controls">
                  <button type="button" onClick={() => changePlayerCount(-1)} disabled={hotseatPlayers.length <= 2}>-</button>
                  <button type="button" onClick={() => changePlayerCount(1)} disabled={hotseatPlayers.length >= (isExtended ? 8 : 4)}>+</button>
                </div>
                <div className="hotseat-names">
                  {hotseatPlayers.map((player, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={player.name}
                      onChange={(e) => updateHotseatPlayer(idx, e.target.value)}
                      placeholder={`Player ${idx + 1}`}
                      maxLength={20}
                      className="code-input"
                      style={{ marginBottom: '8px' }}
                    />
                  ))}
                </div>

                {localIp && (
                  <div className="companion-banner" style={{ display: 'flex', alignItems: 'center', gap: '20px', marginTop: '15px', padding: '15px', background: 'rgba(252,163,17,0.1)', borderRadius: '8px', border: '1px dashed #fca311' }}>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ margin: '0 0 10px 0', color: '#fca311' }}>📱 Mobile Companion</h4>
                      <p style={{ margin: 0, fontSize: '14px', color: '#e0e0e0' }}>
                        To view your secret cards on your phone, connect to the same Wi-Fi and scan the QR code or visit:<br/>
                        <strong style={{ display: 'block', marginTop: '8px', fontSize: '16px', wordBreak: 'break-all' }}>http://{localIp}:3001/#/companion</strong>
                      </p>
                    </div>
                    <div style={{ background: 'white', padding: '10px', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <QRCodeSVG value={`http://${localIp}:3001/#/companion`} size={100} />
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {mode === 'join' && (
              <div className="form-group">
                <label htmlFor="gameCode">Game Code</label>
                <input
                  id="gameCode"
                  type="text"
                  value={gameCode}
                  onChange={(e) => setGameCode(e.target.value.toUpperCase())}
                  placeholder="Enter 6-letter code"
                  maxLength={6}
                  className="code-input"
                />
              </div>
            )}
            
            {error && <div className="error-message">{error}</div>}
            
            <button type="submit" className="submit-btn">
              {mode === 'create' ? 'Create Game' : mode === 'join' ? 'Join Game' : 'Start Hotseat'}
            </button>
          </form>
        )}

        <div className="lobby-footer">
          <p>2-8 Players • First to 10 Victory Points Wins</p>
          <p className="credits">Created by <span className="creator-name">TaShUOP</span></p>
        </div>
      </div>
      
      {/* Rules Modal */}
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {/* Settings Modal */}
      {showSettings && (
        <div className="rules-modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="rules-modal settings-modal" onClick={e => e.stopPropagation()}>
            <button className="rules-close-btn" onClick={() => setShowSettings(false)}>×</button>
            
            <div className="rules-header settings-header">
              <h2 className="settings-title">
                <span className="settings-icon">⚡</span> Server Config
              </h2>
            </div>
            
            <div className="rules-container settings-container">
              <div className="form-group settings-group">
                <label className="settings-label">Custom Backend URL</label>
                <div className="settings-input-wrapper">
                  <div className="settings-input-icon">🌐</div>
                  <input
                    type="text"
                    value={tempUrl}
                    onChange={(e) => setTempUrl(e.target.value)}
                    className="code-input settings-input"
                    placeholder="http://localhost:3001"
                  />
                </div>
                <p className="settings-hint">
                  Specify a custom server address to play on a private instance.
                </p>
              </div>
              <button className="submit-btn settings-save-btn" onClick={handleSaveSettings}>
                Save & Reconnect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Lobby;
