import React, { useEffect, useState } from 'react';
import { apiService } from '../shared/apiService';
import { Plus, School } from 'lucide-react';

interface ManageTenantsProps {
  user: any;
}

const ManageTenants: React.FC<ManageTenantsProps> = ({ user }) => {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTenants = async () => {
      try {
        const data = await apiService.getAdminTenants();
        setTenants(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (user?.role === 0) {
      loadTenants();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (user?.role !== 0) {
    return <div>Access Denied. Only SystemAdmin can view this page.</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600 }}>Manage Tenants</h1>
          <p style={{ color: 'var(--text-secondary)' }}>View registered schools and organizations</p>
        </div>
        <button className="btn btn-primary">
          <Plus size={18} />
          Add Tenant
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading tenants...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Tenant Info</th>
                <th>Domain</th>
                <th>Tenant ID</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.tenantId}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '36px', height: '36px', background: 'var(--bg-app)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <School size={18} color="var(--primary)" />
                      </div>
                      <div style={{ fontWeight: 500 }}>{t.name}</div>
                    </div>
                  </td>
                  <td><span className="badge badge-gray">{t.domain}</span></td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-secondary)' }}>{t.tenantId}</span></td>
                  <td>
                    {t.isActive ? (
                      <span className="badge badge-green">Active</span>
                    ) : (
                      <span className="badge" style={{ background: '#fef2f2', color: '#ef4444' }}>Inactive</span>
                    )}
                  </td>
                </tr>
              ))}
              {tenants.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '32px' }}>No tenants found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ManageTenants;
