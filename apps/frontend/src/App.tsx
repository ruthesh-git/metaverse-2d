import { useState } from 'react';
import { Auth } from './components/Auth';
import { SpaceSelector } from './components/SpaceSelector';
import { Game } from './components/Game';
import { useAuthStore } from './store/authStore';
import './App.css';

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const username = useAuthStore((state) => state.username);
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);

  const handleLogout = () => {
    logout();
    setSelectedSpaceId(null);
  };

  const handleLeaveSpace = () => {
    setSelectedSpaceId(null);
  };

  // Not authenticated - show login
  if (!isAuthenticated) {
    return <Auth />;
  }

  // Authenticated but no space selected - show space selector
  if (!selectedSpaceId) {
    return (
      <>
        <div className="app-header">
          <span>Welcome, {username}!</span>
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
        <SpaceSelector onSelectSpace={setSelectedSpaceId} />
      </>
    );
  }

  // In a space - show game
  return (
    <>
      <div className="app-header">
        <span>Space: {selectedSpaceId.slice(0, 8)}...</span>
        <div className="header-actions">
          <button onClick={handleLeaveSpace} className="leave-btn">
            Leave Space
          </button>
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </div>
      <Game spaceId={selectedSpaceId} />
    </>
  );
}

export default App;