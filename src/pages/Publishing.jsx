import React, { useState } from 'react';

function Publishing() {
  const [mode, setMode] = useState('auto'); // auto or manual
  const [pendingContents, setPendingContents] = useState([
    {
      id: '1',
      title: '油皮别再这样化妆了！难怪你一直脱妆',
      content: '姐妹们！我终于找到了油皮不脱妆的方法！',
      image: 'cover1.png',
      scheduledTime: null,
      status: 'pending',
      createdAt: '2026-04-23 10:30:00'
    },
    {
      id: '2',
      title: '99%的人都不知道的底妆技巧',
      content: '今天来分享一个99%的人都不知道的技巧...',
      image: 'cover2.png',
      scheduledTime: '2026-04-23 15:00:00',
      status: 'scheduled',
      createdAt: '2026-04-23 09:20:00'
    }
  ]);
  const [selectedContent, setSelectedContent] = useState(null);
  const [publishedToday, setPublishedToday] = useState([]);

  const handlePublish = async (id) => {
    // TODO: Call publishing API
    console.log('Publishing:', id);
  };

  const handleDelete = (id) => {
    setPendingContents(pendingContents.filter(c => c.id !== id));
    if (selectedContent?.id === id) {
      setSelectedContent(null);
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
          </div>
          {pendingContents.length > 0 ? (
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
          ) : (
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