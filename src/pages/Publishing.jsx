import React, { useState, useEffect } from 'react';

function Publishing() {
  const [mode, setMode] = useState('auto'); // auto or manual
  const [pendingContents, setPendingContents] = useState([]);
  const [selectedContent, setSelectedContent] = useState(null);
  const [publishedToday, setPublishedToday] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load pending content on mount
  useEffect(() => {
    loadPendingContent();
  }, []);

  const loadPendingContent = async () => {
    setLoading(true);
    setError('');
    try {
      if (window.electronAPI) {
        const response = await window.electronAPI.getPendingContent();
        if (response.success) {
          setPendingContents(response.data?.pending || []);
          setPublishedToday(response.data?.published || []);
        } else {
          setError(response.error || '加载失败');
        }
      } else {
        setError('electronAPI 不可用');
      }
    } catch (e) {
      console.error('Load pending error:', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (id) => {
    try {
      if (window.electronAPI) {
        const response = await window.electronAPI.publishContent(id);
        if (response.success) {
          // Remove from pending, add to published
          const published = pendingContents.find(c => c.id === id);
          if (published) {
            setPublishedToday([...publishedToday, { ...published, publishedAt: new Date().toLocaleString() }]);
          }
          setPendingContents(pendingContents.filter(c => c.id !== id));
          if (selectedContent?.id === id) {
            setSelectedContent(null);
          }
        }
      }
    } catch (e) {
      console.error('Publish error:', e);
    }
  };

  const handleDelete = async (id) => {
    try {
      if (window.electronAPI) {
        const response = await window.electronAPI.deletePending(id);
        if (response.success) {
          setPendingContents(pendingContents.filter(c => c.id !== id));
          if (selectedContent?.id === id) {
            setSelectedContent(null);
          }
        }
      } else {
        // Fallback: local update
        setPendingContents(pendingContents.filter(c => c.id !== id));
        if (selectedContent?.id === id) {
          setSelectedContent(null);
        }
      }
    } catch (e) {
      console.error('Delete error:', e);
    }
  };

  return (
    <div className="split-layout">
      <div className="split-left">
        {/* Mode & Stats */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
            <div>
              <label className="form-label">发布模式</label>
              <select className="form-select" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="auto">自动发布</option>
                <option value="manual">手动审核后发布</option>
              </select>
            </div>
            <div style={{ flex: 1, textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: '#747d8c' }}>今日已发布</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2ed573' }}>{publishedToday.length}</div>
            </div>
          </div>
        </div>

        {/* Pending List */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">待发布列表 ({pendingContents.length})</span>
            <button className="btn btn-secondary" onClick={loadPendingContent}>刷新</button>
          </div>
          {loading && <div className="empty-state-text">加载中...</div>}
          {error && <div style={{ color: '#ff4757', padding: '10px' }}>{error}</div>}
          {!loading && !error && pendingContents.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>发布时间</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {pendingContents.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedContent(c)}
                    style={{ cursor: 'pointer', backgroundColor: selectedContent?.id === c.id ? '#f8f9fa' : 'transparent' }}
                  >
                    <td>{c.title}</td>
                    <td>{c.scheduledTime || '立即'}</td>
                    <td>
                      <span className={`badge ${c.status === 'scheduled' ? 'badge-warning' : 'badge-success'}`}>
                        {c.status === 'scheduled' ? '已排期' : '待发布'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-success"
                        style={{ padding: '4px 8px', fontSize: '12px', marginRight: '5px' }}
                        onClick={(e) => { e.stopPropagation(); handlePublish(c.id); }}
                      >
                        发布
                      </button>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                        onClick={(e) => { e.stopPropagation(); }}
                      >
                        编辑
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && !error && pendingContents.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">📤</div>
              <div className="empty-state-text">暂无待发布内容</div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Preview */}
      <div className="split-right">
        {selectedContent ? (
          <div>
            <div className="detail-section">
              <h3>{selectedContent.title}</h3>
            </div>
            <div className="detail-section">
              <div className="detail-label">正文</div>
              <div className="detail-content">{selectedContent.content}</div>
            </div>
            <div className="detail-section">
              <div className="detail-label">封面</div>
              <div style={{ width: '100%', height: '150px', backgroundColor: '#f1f2f6', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: '#747d8c' }}>{selectedContent.image}</span>
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">创建时间</div>
              <div className="detail-content">{selectedContent.createdAt}</div>
            </div>
            <div style={{ marginTop: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary">预览</button>
              <button className="btn btn-secondary">编辑</button>
              <button className="btn btn-secondary">延后</button>
            </div>
            <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
              <button className="btn btn-success" onClick={() => handlePublish(selectedContent.id)}>
                立即发布
              </button>
              <button className="btn btn-danger" onClick={() => handleDelete(selectedContent.id)}>
                删除
              </button>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📤</div>
            <div className="empty-state-text">选择内容查看详情</div>
          </div>
        )}

        {/* Published Today */}
        {publishedToday.length > 0 && (
          <div className="card" style={{ marginTop: '20px' }}>
            <div className="card-header">
              <span className="card-title">今日发布</span>
            </div>
            {publishedToday.map((p) => (
              <div key={p.id} style={{ padding: '10px 0', borderBottom: '1px solid #eee' }}>
                <div style={{ fontWeight: '500' }}>{p.title}</div>
                <div style={{ fontSize: '12px', color: '#747d8c' }}>{p.publishedAt}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Publishing;