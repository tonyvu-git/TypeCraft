import React, { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { loginAsync } from './authSlice';

const Login: React.FC = () => {
  const [username, setUsername] = useState('student1');
  const [password, setPassword] = useState('password123');
  const dispatch = useAppDispatch();
  const { status, error } = useAppSelector((state) => state.auth);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(loginAsync({ username, password }));
  };

  return (
    <div className="login-page">
      <div className="login-box">
        <div className="login-title">⛏ TypeCraft ⛏</div>
        <div className="panel-pixel">
          <h2 style={{ textAlign: 'center', fontSize: '24px' }}>Enter the Mine</h2>
          <form onSubmit={handleSubmit} className="flex-col gap-3">
            <div>
              <label style={{ fontSize: '18px', color: '#666', display: 'block', marginBottom: '4px' }}>Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username..."
              />
            </div>
            <div>
              <label style={{ fontSize: '18px', color: '#666', display: 'block', marginBottom: '4px' }}>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password..."
              />
            </div>
            <button type="submit" className="btn-pixel primary w-full" disabled={status === 'loading'} style={{ marginTop: '8px' }}>
              {status === 'loading' ? '⏳ Connecting...' : '⚔ Enter World'}
            </button>
            {error && (
              <div style={{ background: 'rgba(255,0,0,0.1)', border: '2px solid var(--mc-redstone)', padding: '8px', color: 'var(--mc-redstone)', textAlign: 'center' }}>
                {error}
              </div>
            )}
          </form>
        </div>
        <p style={{ marginTop: '16px', fontSize: '16px', color: '#555', textAlign: 'center' }}>
          Demo: student1 / password123
        </p>
      </div>
    </div>
  );
};

export default Login;
