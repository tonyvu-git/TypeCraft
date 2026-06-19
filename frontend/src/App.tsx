import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAppSelector, useAppDispatch } from './app/hooks';
import { fetchItemManifest } from './features/game/gameDataSlice';
import Layout from './shared/components/Layout';
import Login from './features/auth/Login';
import Dashboard from './features/dashboard/Dashboard';
import Inventory from './features/inventory/Inventory';
import PhaserWrapper from './features/game/PhaserWrapper';
import CraftingTable from './features/crafting/CraftingTable';
import Shop from './features/shop/Shop';
import Analytics from './features/analytics/Analytics';
import ParticleSystem from './shared/components/ParticleSystem';

function App() {
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [isAppLocked, setIsAppLocked] = useState(false);

  useEffect(() => {
    const handleApiExpired = () => setIsAppLocked(true);
    window.addEventListener('api_expired', handleApiExpired);
    return () => window.removeEventListener('api_expired', handleApiExpired);
  }, []);

  useEffect(() => {
    if (user && !isAppLocked) {
      dispatch(fetchItemManifest());
    }
  }, [user, dispatch, isAppLocked]);

  if (isAppLocked) {
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: '#111827', color: '#f87171',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999, fontFamily: 'sans-serif'
      }}>
        <div style={{ fontSize: '64px', marginBottom: '24px' }}>🔒</div>
        <h1 style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '16px' }}>Ứng dụng đã bị khóa</h1>
        <p style={{ fontSize: '18px', color: '#9ca3af' }}>Ứng dụng đã hết hạn API hoặc API Key không hợp lệ.</p>
        <p style={{ fontSize: '18px', color: '#9ca3af' }}>Vui lòng liên hệ quản trị viên.</p>
      </div>
    );
  }

  return (
    <>
      <ParticleSystem />
      <Router>
        <Routes>
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
          
          {/* Protected Routes */}
          <Route path="/" element={user ? <Layout /> : <Navigate to="/login" />}>
            <Route index element={<Dashboard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="crafting" element={<CraftingTable />} />
            <Route path="shop" element={<Shop />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="game" element={<PhaserWrapper />} />
          </Route>
        </Routes>
      </Router>
    </>
  );
}

export default App;
