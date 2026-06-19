import React, { useEffect, useState } from 'react';
import { useAppSelector } from '../../app/hooks';
import { apiService } from '../../shared/api/apiService';
import type { Lesson } from '../../shared/api/apiService';
import { Link } from 'react-router-dom';

const GAME_MODE_LABELS = ['DarkCave', 'Mining', 'Survival', 'Builder', 'EnchantingTable'];
const GAME_MODE_ICONS = ['🕯️', '⛏️', '🗡️', '🏗️', '🔮'];

const Dashboard: React.FC = () => {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    apiService.getLessons().then(setLessons);
  }, []);

  // XP progress within current level
  const currentXP = user?.totalXP ?? 0;
  const xpForCurrentLevel = Math.pow((user?.currentLevel ?? 1), 1.5) * 100;
  const xpForNextLevel = Math.pow((user?.currentLevel ?? 1) + 1, 1.5) * 100;
  const xpProgress = Math.min(100, ((currentXP - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100);

  const unlockedCount = lessons.filter(l => (user?.currentLevel ?? 1) >= l.requiredLevel).length;

  return (
    <div className="flex-col gap-4">
      {/* Stats Row */}
      <div className="stats-grid">
        <div className="panel-dark stat-card animate-in">
          <div className="stat-card-icon">⚔</div>
          <div className="stat-card-value">{user?.currentLevel}</div>
          <div className="stat-card-label">Level</div>
        </div>
        <div className="panel-dark stat-card animate-in" style={{ animationDelay: '0.05s' }}>
          <div className="stat-card-icon">✨</div>
          <div className="stat-card-value">{user?.totalXP}</div>
          <div className="stat-card-label">Total XP</div>
        </div>
        <div className="panel-dark stat-card animate-in" style={{ animationDelay: '0.1s' }}>
          <div className="stat-card-icon">🔥</div>
          <div className="stat-card-value">{user?.streakDays}</div>
          <div className="stat-card-label">Day Streak</div>
        </div>
        <div className="panel-dark stat-card animate-in" style={{ animationDelay: '0.15s' }}>
          <div className="stat-card-icon">📚</div>
          <div className="stat-card-value">{unlockedCount}/{lessons.length}</div>
          <div className="stat-card-label">Lessons</div>
        </div>
      </div>

      {/* XP Progress */}
      <div className="panel-dark animate-in" style={{ animationDelay: '0.2s' }}>
        <div className="flex justify-between items-center" style={{ marginBottom: '8px' }}>
          <span style={{ fontSize: '20px' }}>⚔ Level {user?.currentLevel}</span>
          <span style={{ fontSize: '18px', color: '#888' }}>→ Level {(user?.currentLevel ?? 0) + 1}</span>
        </div>
        <div className="xp-bar-container">
          <div className="xp-bar-fill" style={{ width: `${Math.max(5, xpProgress)}%` }}></div>
          <span className="xp-bar-text">{currentXP} / {Math.floor(xpForNextLevel)} XP</span>
        </div>
      </div>

      {user?.xpBoostEndTime && new Date(user.xpBoostEndTime) > new Date() && (
        <div className="panel-dark animate-in" style={{ animationDelay: '0.22s', border: '2px solid #FFD700', background: 'rgba(255, 215, 0, 0.1)' }}>
          <div className="flex justify-between items-center">
            <span style={{ fontSize: '20px', color: '#FFD700', fontWeight: 'bold', textShadow: '1px 1px 0 #000' }}>
              ⚡ +{Math.round(user.activeXpBoostMultiplier * 100)}% XP BOOST ACTIVE
            </span>
            <span style={{ fontSize: '18px', color: '#FFF' }}>
              Expires at: {new Date(user.xpBoostEndTime).toLocaleTimeString()}
            </span>
          </div>
        </div>
      )}

      {/* Lessons */}
      <div className="panel-dark animate-in" style={{ animationDelay: '0.25s' }}>
        <h2>📜 Available Lessons</h2>
        <div className="flex-col gap-2">
          {[...lessons].sort((a, b) => a.requiredLevel - b.requiredLevel).map(lesson => {
            const isLocked = (user?.currentLevel ?? 1) < lesson.requiredLevel;
            return (
              <div
                key={lesson.lessonId}
                className="lesson-row"
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  opacity: isLocked ? 0.5 : 1,
                  transition: 'opacity 0.3s',
                }}
              >
                <div>
                  <span className="lesson-title">
                    {isLocked ? '🔒 ' : ''}{lesson.title}
                  </span>
                  <div className="lesson-meta">
                    <span className="mode-badge">{GAME_MODE_ICONS[lesson.gameMode]} {GAME_MODE_LABELS[lesson.gameMode]}</span>
                    <span>Target: {lesson.targetBPM} BPM</span>
                    <span>Req Lv: {lesson.requiredLevel}</span>
                  </div>
                </div>
                {isLocked ? (
                  <span style={{
                    background: '#555', color: '#999', padding: '8px 16px',
                    borderRadius: '4px', fontWeight: 'bold', fontSize: '14px',
                    cursor: 'not-allowed',
                  }}>
                    🔒 Unlock at Lv.{lesson.requiredLevel}
                  </span>
                ) : (
                  <Link to={`/game?mode=${lesson.gameMode}&lessonId=${lesson.lessonId}`} style={{
                    background: '#4CAF50', color: '#fff', padding: '8px 16px',
                    borderRadius: '4px', textDecoration: 'none', fontWeight: 'bold',
                  }}>
                    ▶ Play
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
