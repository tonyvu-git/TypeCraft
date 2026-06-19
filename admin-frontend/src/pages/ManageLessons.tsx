import React, { useEffect, useState } from 'react';
import { apiService } from '../shared/apiService';
import { X, BookOpen, Plus, Trash2, Wand2, ChevronDown, ChevronRight } from 'lucide-react';

interface Spell {
  word: string;
  sequence: string;
}

interface EnchantItem {
  item_id: string;
  display_name: string;
  spells: Spell[];
}

interface EnchantingContent {
  mode: string;
  language: string;
  items_to_enchant: EnchantItem[];
}

const GAME_MODE_LABELS: Record<string, string> = {
  DarkCave: '🕯️ Dark Cave',
  Mining: '⛏️ Layered Mining',
  Survival: '⚔️ Crafting & Survival',
  Builder: '🏗️ Command Builder',
  EnchantingTable: '🔮 Enchanting Table',
};

const ManageLessons: React.FC = () => {
  const [lessons, setLessons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingLesson, setEditingLesson] = useState<any>(null);
  const [enchantData, setEnchantData] = useState<EnchantingContent | null>(null);
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // New spell form state
  const [addingSpellFor, setAddingSpellFor] = useState<number | null>(null);
  const [newWord, setNewWord] = useState('');
  const [newSequence, setNewSequence] = useState('');

  const loadLessons = async () => {
    try {
      const data = await apiService.getAdminLessons();
      setLessons(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLessons();
  }, []);

  const openEditor = (lesson: any) => {
    setEditingLesson(lesson);
    setDirty(false);
    setAddingSpellFor(null);
    try {
      const parsed = JSON.parse(lesson.contentData || '{}');
      setEnchantData(parsed);
      // Expand first item by default
      setExpandedItems(new Set([0]));
    } catch {
      setEnchantData(null);
    }
  };

  const closeEditor = () => {
    if (dirty && !confirm('Bạn có thay đổi chưa lưu. Đóng mà không lưu?')) return;
    setEditingLesson(null);
    setEnchantData(null);
    setExpandedItems(new Set());
    setDirty(false);
  };

  const toggleItem = (idx: number) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  };

  // ── Spell CRUD ──

  const updateSpell = (itemIdx: number, spellIdx: number, field: keyof Spell, value: string) => {
    if (!enchantData) return;
    const updated = { ...enchantData };
    updated.items_to_enchant = updated.items_to_enchant.map((item, i) => {
      if (i !== itemIdx) return item;
      return {
        ...item,
        spells: item.spells.map((s, j) => j === spellIdx ? { ...s, [field]: value } : s),
      };
    });
    setEnchantData(updated);
    setDirty(true);
  };

  const removeSpell = (itemIdx: number, spellIdx: number) => {
    if (!enchantData) return;
    const item = enchantData.items_to_enchant[itemIdx];
    if (item.spells.length <= 5) {
      alert('Mỗi vật phẩm cần tối thiểu 5 từ (spells).');
      return;
    }
    const updated = { ...enchantData };
    updated.items_to_enchant = updated.items_to_enchant.map((item, i) => {
      if (i !== itemIdx) return item;
      return { ...item, spells: item.spells.filter((_, j) => j !== spellIdx) };
    });
    setEnchantData(updated);
    setDirty(true);
  };

  const addSpell = (itemIdx: number) => {
    if (!newWord.trim() || !newSequence.trim()) {
      alert('Vui lòng nhập cả Từ (Word) và Trình tự phím (Sequence).');
      return;
    }
    if (!enchantData) return;
    const updated = { ...enchantData };
    updated.items_to_enchant = updated.items_to_enchant.map((item, i) => {
      if (i !== itemIdx) return item;
      return { ...item, spells: [...item.spells, { word: newWord.trim(), sequence: newSequence.trim() }] };
    });
    setEnchantData(updated);
    setDirty(true);
    setNewWord('');
    setNewSequence('');
    setAddingSpellFor(null);
  };

  // ── Save ──

  const handleSave = async () => {
    if (!editingLesson || !enchantData) return;
    setSaving(true);
    try {
      const contentData = JSON.stringify(enchantData);
      await apiService.updateLessonContent(editingLesson.lessonId, contentData);
      setDirty(false);
      loadLessons();
      alert('Đã lưu thành công!');
    } catch (e: any) {
      alert(`Lỗi khi lưu: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600 }}>Manage Lessons</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Quản lý danh sách từ vựng cho bài học Enchanting Table</p>
      </div>

      {/* Other lessons - read-only table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BookOpen size={18} style={{ color: 'var(--text-secondary)' }} />
          <h2 style={{ fontSize: '16px', fontWeight: 600 }}>All Lessons</h2>
          <span className="badge badge-gray" style={{ marginLeft: '4px' }}>{lessons.length}</span>
        </div>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Game Mode</th>
                <th>Level</th>
                <th>BPM</th>
                <th>Spells</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {lessons.map((lesson) => {
                let spellCount = 0;
                if (lesson.gameMode === 'EnchantingTable' && lesson.contentData) {
                  try {
                    const d = JSON.parse(lesson.contentData);
                    spellCount = (d.items_to_enchant || []).reduce((sum: number, item: any) => sum + (item.spells?.length || 0), 0);
                  } catch { /* ignore */ }
                }
                return (
                  <tr key={lesson.lessonId}>
                    <td style={{ fontWeight: 500 }}>{lesson.title}</td>
                    <td><span className="badge badge-blue">{GAME_MODE_LABELS[lesson.gameMode] || lesson.gameMode}</span></td>
                    <td>{lesson.requiredLevel}</td>
                    <td>{lesson.targetBPM}</td>
                    <td>
                      {lesson.gameMode === 'EnchantingTable' ? (
                        <span className="badge badge-green">🔮 {spellCount} từ</span>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>—</span>
                      )}
                    </td>
                    <td>
                      {lesson.gameMode === 'EnchantingTable' ? (
                        <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => openEditor(lesson)}>
                          <Wand2 size={14} /> Edit Spells
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Read-only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Spell Editor Modal ── */}
      {editingLesson && enchantData && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '900px', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '18px' }}>🔮 {editingLesson.title}</h2>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Level {editingLesson.requiredLevel} • Target {editingLesson.targetBPM} BPM
                  {dirty && <span style={{ color: 'var(--danger)', marginLeft: '12px', fontWeight: 600 }}>● Chưa lưu</span>}
                </p>
              </div>
              <button className="close-btn" onClick={closeEditor}><X size={20} /></button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
              {enchantData.items_to_enchant.map((item, itemIdx) => (
                <div key={itemIdx} style={{
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '12px',
                  overflow: 'hidden',
                }}>
                  {/* Item Header */}
                  <div
                    style={{
                      padding: '12px 16px',
                      backgroundColor: 'var(--bg-app)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      userSelect: 'none',
                    }}
                    onClick={() => toggleItem(itemIdx)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {expandedItems.has(itemIdx) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      <span style={{ fontWeight: 600 }}>{item.display_name}</span>
                      <span className="badge badge-gray" style={{ fontSize: '11px' }}>{item.item_id}</span>
                    </div>
                    <span className="badge badge-green">{item.spells.length} từ</span>
                  </div>

                  {/* Spell List */}
                  {expandedItems.has(itemIdx) && (
                    <div style={{ padding: '12px 16px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr>
                            <th style={{ textAlign: 'left', padding: '6px 8px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid var(--border-light)' }}>#</th>
                            <th style={{ textAlign: 'left', padding: '6px 8px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid var(--border-light)' }}>Từ (Word)</th>
                            <th style={{ textAlign: 'left', padding: '6px 8px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid var(--border-light)', width: '55%' }}>Trình tự phím (Sequence)</th>
                            <th style={{ textAlign: 'center', padding: '6px 8px', borderBottom: '1px solid var(--border-light)', width: '60px' }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {item.spells.map((spell, spellIdx) => (
                            <tr key={spellIdx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>{spellIdx + 1}</td>
                              <td style={{ padding: '4px 4px' }}>
                                <input
                                  type="text"
                                  className="form-control"
                                  value={spell.word}
                                  onChange={e => updateSpell(itemIdx, spellIdx, 'word', e.target.value)}
                                  style={{ padding: '6px 8px', fontSize: '13px', width: '100%' }}
                                />
                              </td>
                              <td style={{ padding: '4px 4px' }}>
                                <input
                                  type="text"
                                  className="form-control"
                                  value={spell.sequence}
                                  onChange={e => updateSpell(itemIdx, spellIdx, 'sequence', e.target.value)}
                                  style={{ padding: '6px 8px', fontSize: '13px', fontFamily: 'monospace', width: '100%' }}
                                />
                              </td>
                              <td style={{ padding: '4px 8px', textAlign: 'center' }}>
                                <button
                                  className="btn btn-outline"
                                  style={{ padding: '4px', color: 'var(--danger)', border: 'none' }}
                                  onClick={() => removeSpell(itemIdx, spellIdx)}
                                  title="Xóa từ này"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {/* Add new spell */}
                      {addingSpellFor === itemIdx ? (
                        <div style={{
                          display: 'flex', gap: '8px', alignItems: 'center', marginTop: '10px',
                          padding: '10px 8px', backgroundColor: '#f8fafc', borderRadius: 'var(--radius-md)',
                        }}>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Từ (VD: Đất)"
                            value={newWord}
                            onChange={e => setNewWord(e.target.value)}
                            style={{ flex: 1, padding: '6px 8px', fontSize: '13px' }}
                            autoFocus
                          />
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Sequence (VD: d d a a t s)"
                            value={newSequence}
                            onChange={e => setNewSequence(e.target.value)}
                            style={{ flex: 2, padding: '6px 8px', fontSize: '13px', fontFamily: 'monospace' }}
                            onKeyDown={e => e.key === 'Enter' && addSpell(itemIdx)}
                          />
                          <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => addSpell(itemIdx)}>
                            Thêm
                          </button>
                          <button className="btn btn-outline" style={{ padding: '6px 10px', fontSize: '13px' }} onClick={() => { setAddingSpellFor(null); setNewWord(''); setNewSequence(''); }}>
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          className="btn btn-outline"
                          style={{ marginTop: '10px', padding: '6px 12px', fontSize: '13px', color: 'var(--primary)' }}
                          onClick={() => { setAddingSpellFor(itemIdx); setNewWord(''); setNewSequence(''); }}
                        >
                          <Plus size={14} /> Thêm từ mới
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer */}
            <div style={{
              display: 'flex', gap: '12px', justifyContent: 'flex-end',
              paddingTop: '16px', borderTop: '1px solid var(--border-light)', marginTop: '12px',
            }}>
              <button className="btn btn-outline" onClick={closeEditor}>Đóng</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={!dirty || saving}>
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageLessons;
