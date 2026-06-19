import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout } from '../../features/auth/authSlice';
import { toggleMute } from '../../features/game/gameSlice';

const Layout: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAppSelector((state) => state.auth);
  const isMuted = useAppSelector((state) => state.game.isMuted);
  const [boostTimeLeft, setBoostTimeLeft] = useState('');

  // Live countdown timer for XP boost
  useEffect(() => {
    if (!user?.xpBoostEndTime) {
      setBoostTimeLeft('');
      return;
    }

    const updateTimer = () => {
      const end = new Date(user.xpBoostEndTime!).getTime();
      const now = Date.now();
      const diff = end - now;
      if (diff <= 0) {
        setBoostTimeLeft('');
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setBoostTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [user?.xpBoostEndTime]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path ? 'sidebar-link active' : 'sidebar-link';

  const [isFullscreen, setIsFullscreen] = useState(false);

  // Track fullscreen state
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const isGameMode = location.pathname.startsWith('/game');

  return (
    <div className={`app-container ${isGameMode ? 'game-mode' : ''}`}>
      <nav className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '30px' }}>
          <div className="navbar-brand">⛏ TypeCraft</div>
          <button 
            className="btn-pixel primary" 
            onClick={(e) => { e.currentTarget.blur(); toggleFullscreen(); }} 
            style={{ fontSize: '16px', padding: '8px 16px', letterSpacing: '1px', textTransform: 'uppercase' }}
            title="Toggle Fullscreen"
          >
            <span>{isFullscreen ? '><' : '⛶'}</span>
            <span style={{ marginLeft: '8px' }}>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
          </button>
        </div>
        <div className="navbar-user">
          <div className="navbar-stats">
            <div className="stat-badge">
              <span className="stat-icon">⚔</span>
              <span>Lv.</span>
              <span className="stat-value">{user?.currentLevel}</span>
            </div>
            <div className="stat-badge">
              <span className="stat-icon">✨</span>
              <span>XP</span>
              <span className="stat-value">{user?.totalXP}</span>
            </div>
            <div className="stat-badge">
              <span className="stat-icon">🔥</span>
              <span>Streak</span>
              <span className="stat-value">{user?.streakDays}</span>
            </div>
            <div className="stat-badge" style={{ borderColor: '#ffd700' }}>
              <span className="stat-icon">🥇</span>
              <span style={{ color: '#ffd700' }}>Gold</span>
              <span className="stat-value" style={{ color: '#ffd700' }}>{user?.goldBalance ?? 0}</span>
            </div>
            {boostTimeLeft && (
              <div className="stat-badge" style={{ 
                borderColor: '#50c878', 
                background: 'rgba(80, 200, 120, 0.15)',
                animation: 'pulse 2s ease-in-out infinite'
              }}>
                <span className="stat-icon">⚡</span>
                <span style={{ color: '#50c878' }}>+{Math.round((user?.activeXpBoostMultiplier ?? 0) * 100)}% XP</span>
                <span className="stat-value" style={{ color: '#50c878' }}>{boostTimeLeft}</span>
              </div>
            )}
          </div>
          <span style={{ fontSize: '20px' }}>[ {user?.displayName} ]</span>

          <button 
            className="btn-pixel" 
            onClick={(e) => { e.currentTarget.blur(); dispatch(toggleMute()); }} 
            style={{ fontSize: '16px', padding: '6px 12px', marginRight: '8px' }}
            title="Toggle Audio"
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
          <button className="btn-pixel" onClick={handleLogout} style={{ fontSize: '16px', padding: '6px 12px' }}>Logout</button>
        </div>
      </nav>
      
      <div className="main-content">
        <aside className="sidebar">
          <Link to="/" className={isActive('/')}>
            <span className="sidebar-icon">📊</span>
            <span className="sidebar-text">Dashboard</span>
          </Link>
          <Link to="/inventory" className={isActive('/inventory')}>
            <span className="sidebar-icon">🎒</span>
            <span className="sidebar-text">Inventory</span>
          </Link>
          <Link to="/crafting" className={isActive('/crafting')}>
            <span className="sidebar-icon">🔨</span>
            <span className="sidebar-text">Crafting</span>
          </Link>
          <Link to="/shop" className={isActive('/shop')}>
            <span className="sidebar-icon">🏪</span>
            <span className="sidebar-text">Shop</span>
          </Link>
          <Link to="/analytics" className={isActive('/analytics')}>
            <span className="sidebar-icon">📈</span>
            <span className="sidebar-text">Analytics</span>
          </Link>

          <div className="sidebar-divider"></div>
          <Link to="/game" className="btn-pixel primary w-full sidebar-play-btn" style={{ textAlign: 'center', textDecoration: 'none', marginTop: '8px' }}>
            <span className="sidebar-icon">🎮</span>
            <span className="sidebar-text">Play Game</span>
          </Link>
        </aside>
        
        <main className="content-area">
          <div className="animate-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
