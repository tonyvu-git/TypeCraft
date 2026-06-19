import React, { useEffect, useState } from 'react';
import { apiService } from '../shared/apiService';
import { X, Edit } from 'lucide-react';

const ManageItems: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const [col, setCol] = useState(0);
  const [row, setRow] = useState(0);
  
  const size = 64; // Display larger for better visibility
  const COLUMNS = 27; // Must match frontend configuration

  const loadItems = async () => {
    try {
      const data = await apiService.getAdminItems();
      setItems(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setCol(item.spriteCol || 0);
    setRow(item.spriteRow || 0);
    setShowModal(true);
  };

  const handleSaveSprite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.updateAdminItemSprite(editingItem.itemId, col, row);
      setShowModal(false);
      setEditingItem(null);
      loadItems();
    } catch (e: any) {
      alert(`Failed to save sprite: ${e.message}`);
    }
  };

  const renderSmallSprite = (c: number, r: number) => {
    const s = 32;
    return (
      <div style={{
        width: `${s}px`, height: `${s}px`,
        backgroundImage: `url('/items1.webp')`,
        backgroundSize: `${COLUMNS * s}px auto`,
        backgroundPosition: `-${c * s}px -${r * s}px`,
        imageRendering: 'pixelated',
        display: 'inline-block',
        backgroundColor: 'var(--bg-app)',
        borderRadius: '4px'
      }} />
    );
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600 }}>Manage Items</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Configure item sprite coordinates</p>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading items...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Item ID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Preview</th>
                <th>Sprite Col</th>
                <th>Sprite Row</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.itemId}>
                  <td><span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{item.itemId}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ fontWeight: 500 }}>{item.name}</div>
                    </div>
                  </td>
                  <td><span className="badge badge-gray">{item.itemType}</span></td>
                  <td>
                    {item.itemId.startsWith('I_SKIN_') ? (
                       <span style={{ fontSize: '24px' }}>{item.itemId === 'I_SKIN_LAVA' ? '🔥' : item.itemId === 'I_SKIN_ICE' ? '❄️' : '👑'}</span>
                    ) : (
                       renderSmallSprite(item.spriteCol, item.spriteRow)
                    )}
                  </td>
                  <td>{item.spriteCol}</td>
                  <td>{item.spriteRow}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn btn-outline" 
                        style={{ padding: '6px' }} 
                        onClick={() => openEditModal(item)} 
                        title="Edit Sprite"
                        disabled={item.itemId.startsWith('I_SKIN_')}
                      >
                        <Edit size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '32px' }}>No items found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Edit Sprite: {editingItem?.name}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveSprite}>
              <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', marginTop: '20px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Column (Col):</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    value={col} 
                    onChange={e => setCol(Number(e.target.value))} 
                    min="0"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Row:</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    value={row} 
                    onChange={e => setRow(Number(e.target.value))} 
                    min="0"
                  />
                </div>
              </div>

              <div>
                <h3 style={{ marginBottom: '16px', fontWeight: 600 }}>Preview:</h3>
                <div style={{
                  width: `${size}px`,
                  height: `${size}px`,
                  backgroundImage: `url('/items1.webp')`,
                  backgroundSize: `${COLUMNS * size}px auto`,
                  backgroundPosition: `-${col * size}px -${row * size}px`,
                  imageRendering: 'pixelated',
                  display: 'inline-block',
                  border: '2px solid var(--border-light)',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-secondary)', // dark background to see transparency
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                }} />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '32px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageItems;
