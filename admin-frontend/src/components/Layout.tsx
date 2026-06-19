import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Users, School, LogOut, LayoutDashboard, Image, Wand2 } from 'lucide-react';

interface LayoutProps {
  user: any;
}

const Layout: React.FC<LayoutProps> = ({ user }) => {
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    window.location.href = '/login';
  };

  const isActive = (path: string) => location.pathname === path ? 'nav-link active' : 'nav-link';

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <LayoutDashboard size={24} />
          TypeCraft Admin
        </div>
        
        <nav className="sidebar-nav">
          <Link to="/users" className={isActive('/users')}>
            <Users size={20} />
            Manage Users
          </Link>
          
          {user?.role === 0 && (
            <Link to="/tenants" className={isActive('/tenants')}>
              <School size={20} />
              Manage Tenants
            </Link>
          )}

          <Link to="/items" className={isActive('/items')}>
            <Image size={20} />
            Manage Items
          </Link>

          <Link to="/lessons" className={isActive('/lessons')}>
            <Wand2 size={20} />
            Manage Lessons
          </Link>
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
          <div style={{ padding: '0 12px', marginBottom: '16px' }}>
            <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{user?.displayName}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {user?.role === 0 ? 'System Admin' : 'Tenant Admin'}
            </div>
          </div>
          <button onClick={handleLogout} className="btn btn-outline" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--danger)', borderColor: 'transparent' }}>
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>
      
      <main className="main-content">
        <header className="top-header">
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Admin Portal Version 1.0
          </div>
        </header>
        <div className="content-area">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
