import React, { useEffect, useState } from 'react';
import { apiService } from '../shared/apiService';
import { Plus, X, User as UserIcon, Edit, Trash2, KeyRound, RotateCcw } from 'lucide-react';

interface ManageUsersProps {
  user: any;
}

const ManageUsers: React.FC<ManageUsersProps> = ({ user }) => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  const [formData, setFormData] = useState({
    username: '',
    password: '123',
    displayName: '',
    role: 3,
    currentLevel: 1,
    totalXP: 0,
  });

  const loadUsers = async () => {
    try {
      const data = await apiService.getAdminUsers();
      setUsers(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await apiService.updateAdminUser(editingUser.userId, {
          displayName: formData.displayName,
          role: formData.role,
          currentLevel: formData.role === 3 ? formData.currentLevel : undefined,
          totalXP: formData.role === 3 ? formData.totalXP : undefined,
        });
      } else {
        await apiService.createAdminUser({
          ...formData,
          tenantId: user?.role === 1 ? user.tenantId : null,
        });
      }
      setShowModal(false);
      setEditingUser(null);
      loadUsers();
    } catch (e: any) {
      alert(`Failed to save user: ${e.message}`);
    }
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({ username: '', password: '123', displayName: '', role: 3, currentLevel: 1, totalXP: 0 });
    setShowModal(true);
  };

  const openEditModal = (u: any) => {
    setEditingUser(u);
    setFormData({
      username: u.username,
      password: '',
      displayName: u.displayName,
      role: u.role,
      currentLevel: u.currentLevel || 1,
      totalXP: u.totalXP || 0,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this user?')) {
      try {
        await apiService.deleteAdminUser(id);
        loadUsers();
      } catch (e: any) { alert(e.message); }
    }
  };

  const handleResetPassword = async (id: string) => {
    if (confirm('Are you sure you want to reset password to "123"?')) {
      try {
        await apiService.resetPassword(id);
        alert('Password has been reset to "123"');
      } catch (e: any) { alert(e.message); }
    }
  };

  const handleResetProgress = async (id: string) => {
    if (confirm('Are you sure you want to reset all XP and Level for this student? This action cannot be undone.')) {
      try {
        await apiService.resetProgress(id);
        alert('Progress reset successfully');
      } catch (e: any) { alert(e.message); }
    }
  };

  const getRoleBadge = (role: number) => {
    switch (role) {
      case 0: return <span className="badge badge-blue">SystemAdmin</span>;
      case 1: return <span className="badge badge-blue">TenantAdmin</span>;
      case 2: return <span className="badge badge-green">Teacher</span>;
      case 3: return <span className="badge badge-gray">Student</span>;
      default: return <span className="badge badge-gray">Unknown</span>;
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600 }}>Manage Users</h1>
          <p style={{ color: 'var(--text-secondary)' }}>View and manage platform users</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={18} />
          Add User
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading users...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Tenant ID</th>
                <th>Status</th>
                <th>Stats (Lvl / XP)</th>
                <th>Tokens (In / Out)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.userId}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '36px', height: '36px', background: 'var(--bg-app)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <UserIcon size={18} color="var(--text-secondary)" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{u.displayName}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td>{getRoleBadge(u.role)}</td>
                  <td>{u.tenantId ? <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{u.tenantId.substring(0,8)}...</span> : <span style={{ color: 'var(--text-secondary)' }}>System</span>}</td>
                  <td>
                    {u.isDeleted ? (
                      <span className="badge" style={{ background: '#fef2f2', color: '#ef4444' }}>Deleted</span>
                    ) : (
                      <span className="badge badge-green">Active</span>
                    )}
                  </td>
                  <td>
                    {u.role === 3 ? (
                      <div style={{ fontSize: '13px' }}>
                        <span style={{ color: '#0ea5e9' }}>Lvl {u.currentLevel || 1}</span> / <span style={{ color: '#f59e0b' }}>{u.totalXP || 0} XP</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)' }}>-</span>
                    )}
                  </td>
                  <td>
                    {u.role === 3 ? (
                      <div style={{ fontSize: '13px' }}>
                        <span style={{ color: '#0ea5e9' }}>{u.totalInputTokens || 0}</span> / <span style={{ color: '#8b5cf6' }}>{u.totalOutputTokens || 0}</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)' }}>-</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-outline" style={{ padding: '6px' }} onClick={() => openEditModal(u)} title="Edit" disabled={u.isDeleted}><Edit size={16} /></button>
                      <button className="btn btn-outline" style={{ padding: '6px' }} onClick={() => handleResetPassword(u.userId)} title="Reset Password" disabled={u.isDeleted}><KeyRound size={16} /></button>
                      {u.role === 3 && (
                        <button className="btn btn-outline" style={{ padding: '6px' }} onClick={() => handleResetProgress(u.userId)} title="Reset Progress" disabled={u.isDeleted}><RotateCcw size={16} /></button>
                      )}
                      <button className="btn btn-outline" style={{ padding: '6px', color: u.isDeleted ? '#ccc' : '#ef4444', borderColor: u.isDeleted ? '#eee' : '#ef4444' }} onClick={() => handleDelete(u.userId)} title="Delete" disabled={u.isDeleted}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '32px' }}>No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingUser ? 'Edit User' : 'Add New User'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveUser}>
              {!editingUser && (
                <>
                  <div className="form-group">
                    <label>Username</label>
                    <input type="text" className="form-control" value={formData.username} onChange={e => setFormData({ ...formData, username: e.target.value })} required />
                  </div>

                  <div className="form-group">
                    <label>Password (Default: 123)</label>
                    <input type="text" className="form-control" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} required />
                  </div>
                </>
              )}

              <div className="form-group">
                <label>Display Name</label>
                <input type="text" className="form-control" value={formData.displayName} onChange={e => setFormData({ ...formData, displayName: e.target.value })} required />
              </div>

              <div className="form-group">
                <label>Role</label>
                <select className="form-control" value={formData.role} onChange={e => setFormData({ ...formData, role: Number(e.target.value) })}>
                  {user?.role === 0 && <option value={0}>SystemAdmin</option>}
                  {user?.role === 0 && <option value={1}>TenantAdmin</option>}
                  <option value={2}>Teacher</option>
                  <option value={3}>Student</option>
                </select>
              </div>

              {formData.role === 3 && editingUser && (
                <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Level</label>
                    <input type="number" className="form-control" value={formData.currentLevel} onChange={e => setFormData({ ...formData, currentLevel: Number(e.target.value) })} min={1} />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Total XP</label>
                    <input type="number" className="form-control" value={formData.totalXP} onChange={e => setFormData({ ...formData, totalXP: Number(e.target.value) })} min={0} />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', marginTop: '32px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingUser ? 'Save Changes' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageUsers;
