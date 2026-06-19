import React, { useEffect, useState } from 'react';
import { apiService } from '../../shared/api/apiService';
import type { Analytics as AnalyticsData } from '../../shared/api/apiService';

const KEYBOARD_KEYS = [
  ['Q','W','E','R','T','Y','U','I','O','P'],
  ['A','S','D','F','G','H','J','K','L',';'],
  ['Z','X','C','V','B','N','M',',','.','/'],
];

// Heatmap logic is dynamic based on user data.

function heatColor(value: number): string {
  // 0 = cool blue, 1 = hot red
  if (value > 0.7) return `rgba(255, ${Math.floor(100 - value * 80)}, 50, ${0.4 + value * 0.5})`;
  if (value > 0.4) return `rgba(255, ${Math.floor(180 - value * 100)}, 50, ${0.3 + value * 0.4})`;
  return `rgba(50, ${Math.floor(100 + value * 200)}, 255, ${0.2 + value * 0.3})`;
}

const AnalyticsDashboard: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiService.getAnalytics()
      .then(setData)
      .catch(() => setData({ totalSessions: 0, averageWPM: 0, averageAccuracy: 0, recentSessions: [] }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="panel-dark"><p style={{ color: '#888' }}>Loading analytics...</p></div>;
  if (!data) return null;

  const maxWPM = data.recentSessions.length > 0
    ? Math.max(...data.recentSessions.map(s => s.averageBPM), 1)
    : 1;

  return (
    <div className="flex-col gap-4">
      {/* Summary Stats */}
      <div className="stats-grid animate-in">
        <div className="panel-dark stat-card">
          <div className="stat-card-icon">📊</div>
          <div className="stat-card-value">{data.totalSessions}</div>
          <div className="stat-card-label">Sessions</div>
        </div>
        <div className="panel-dark stat-card animate-in" style={{ animationDelay: '0.05s' }}>
          <div className="stat-card-icon">⚡</div>
          <div className="stat-card-value">{data.averageWPM}</div>
          <div className="stat-card-label">Avg WPM</div>
        </div>
        <div className="panel-dark stat-card animate-in" style={{ animationDelay: '0.1s' }}>
          <div className="stat-card-icon">🎯</div>
          <div className="stat-card-value">{data.averageAccuracy}%</div>
          <div className="stat-card-label">Avg Accuracy</div>
        </div>
        <div className="panel-dark stat-card animate-in" style={{ animationDelay: '0.15s' }}>
          <div className="stat-card-icon">🏆</div>
          <div className="stat-card-value">
            {data.recentSessions.length > 0
              ? Math.max(...data.recentSessions.map(s => s.averageBPM))
              : 0}
          </div>
          <div className="stat-card-label">Best WPM</div>
        </div>
      </div>

      {/* WPM Chart */}
      <div className="panel-dark animate-in" style={{ animationDelay: '0.2s' }}>
        <h2>📈 WPM History (Last {data.recentSessions.length} Sessions)</h2>
        {data.recentSessions.length > 0 ? (
          <div className="analytics-chart">
            {[...data.recentSessions].reverse().map((session, i) => {
              const pct = (session.averageBPM / maxWPM) * 100;
              const barColor = session.accuracy >= 90 ? '#50c878' : session.accuracy >= 70 ? '#ffd700' : '#ff4444';
              return (
                <div key={i} className="chart-bar-col">
                  <div className="chart-bar-value">{session.averageBPM}</div>
                  <div className="chart-bar-wrap">
                    <div
                      className="chart-bar-fill"
                      style={{
                        height: `${Math.max(5, pct)}%`,
                        background: `linear-gradient(180deg, ${barColor} 0%, ${barColor}88 100%)`,
                        boxShadow: `0 0 8px ${barColor}44`,
                      }}
                    />
                  </div>
                  <div className="chart-bar-label">#{i + 1}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ color: '#888', textAlign: 'center', padding: '24px' }}>
            🎮 Play some games to see your WPM history!
          </p>
        )}
      </div>

      {/* Keyboard Heatmap */}
      <div className="panel-dark animate-in" style={{ animationDelay: '0.25s' }}>
        <h2>🔥 Keyboard Heatmap</h2>
        <p style={{ color: '#888', fontSize: '18px', marginBottom: '16px' }}>
          Key usage frequency — brighter = more practiced
        </p>
        <div className="heatmap-keyboard">
          {(() => {
            const heatmapData = data.keyboardHeatmap || {};
            const maxFreq = Math.max(1, ...Object.values(heatmapData)); // Prevent div by 0
            
            return KEYBOARD_KEYS.map((row, ri) => (
              <div key={ri} className="heatmap-row" style={{ paddingLeft: `${ri * 24}px` }}>
                {row.map(key => {
                  const freq = heatmapData[key] || 0;
                  const heat = data.totalSessions === 0 ? 0 : freq / maxFreq;
                  const isHome = 'ASDFJKL;'.includes(key);
                  return (
                    <div
                      key={key}
                      className={`heatmap-key ${isHome ? 'home' : ''}`}
                      style={{ background: heatColor(heat) }}
                    >
                      <span className="heatmap-key-label">{key}</span>
                      <span className="heatmap-key-pct">{freq}</span>
                    </div>
                  );
                })}
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
