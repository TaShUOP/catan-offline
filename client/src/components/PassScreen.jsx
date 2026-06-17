import React from 'react';
import './PassScreen.css';

function PassScreen({ playerName, onReady }) {
  return (
    <div className="pass-screen">
      <div className="pass-content fade-in">
        <h1 className="pass-title">Pass the device to</h1>
        <h2 className="pass-name">{playerName}</h2>
        <div className="pass-icon">🔄</div>
        <p className="pass-desc">It's time for your turn.</p>
        <button className="pass-btn submit-btn" onClick={onReady}>
          I'm Ready!
        </button>
      </div>
    </div>
  );
}

export default PassScreen;
