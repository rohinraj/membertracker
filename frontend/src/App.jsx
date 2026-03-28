import { useState } from 'react';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>Member Tracker</h1>
        <p>Welcome to the Member Tracker Application</p>
        <p className="info">
          Frontend is running on port 5173<br />
          Backend API: <a href="http://localhost:5000/health">http://localhost:5000/health</a>
        </p>
      </header>
    </div>
  );
}

export default App;
