import React, { useState, useEffect } from 'react';

function MaterialLibrary() {
  const [materials, setMaterials] = useState([]);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [filter, setFilter] = useState({
    category: 'all',
    type: 'all',
    keyword: '',
    used: 'all'
  });

  // Mock data
  useEffect(() => {
    const mockMaterials = [
      {
        id: '1',
        title: '油皮必看！夏天持妆8小时的秘密',
        category: '底妆',
        type: '笔记',
        likes: 12500,
        tags: ['油皮', '持妆', '夏天'],
        used: false,
        source: '小红书',
        content: '作为资深油皮，我已经和脱妆斗争了5年...',
        comments: ['求产品链接', '真的有用吗', '试试看',
'油皮真的伤不起', '终于找到组织了'],
        painPoints: ['控油不够', '脱妆快', '需要补妆']
      },
      {
        id: '2',
        title: '99%的人都不知道的底妆技巧',
        category: '技巧',
        type: '教程',
        likes: 8900,
        tags: ['技巧', '新手', '教程'],
        used: true,
        source: '小红书',
        content: '很多人化妆第一步就错了...',
        comments: ['学到了', '原来如此', '试试',
'新手必看', '太实用了'],
        painPoints: ['手法不对', '不服帖', '卡粉']
      },
      {
        id: '3',
        title: '早八人5分钟快速出门妆',
        category: '效率',
        type: '教程',
        likes: 6700,
        tags: ['快速', '通勤', '5分钟'],
        used: false,
        source: '小红书',
        content: '每天早上都迟到？因为你不会化妆...',
        comments: ['太实用了', '拯救早起党', '学到了',
'终于能多睡10分钟', '回购一辈子的'],
        painPoints: ['早上太赶', '没时间化妆', '想多睡']
      }
    ];
    setMaterials(mockMaterials);
  }, []);

  const handleSelectMaterial = (material) => {
    setSelectedMaterial(material);
  };

  return (
    <div className="split-layout">
      <div className="split-left">
        {/* Filters */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">分类</label>
              <select className="form-select" value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })}>
                <option value="all">全部分类</option>
                <option value="底妆">底妆</option>
                <option value="技巧">技巧</option>
                <option value="效率">效率</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">类型</label>
              <select className="form-select" value={filter.type} onChange={(e) => setFilter({ ...filter, type: e.target.value })}>
                <option value="all">全部类型</option>
                <option value="笔记">笔记</option>
                <option value="教程">教程</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">关键词</label>
              <input type="text" className="form-input" placeholder="搜索..." value={filter.keyword} onChange={(e) => setFilter({ ...filter, keyword: e.target.value })} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">使用状态</label>
              <select className="form-select" value={filter.used} onChange={(e) => setFilter({ ...filter, used: e.target.value })}>
                <option value="all">全部</option>
                <option value="unused">未使用</option>
                <option value="used">已使用</option>
              </select>
            </div>
          </div>
        </div>

        {/* Material List */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">素材列表 ({materials.length})</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>标题</th>
                <th>分类</th>
                <th>类型</th>
                <th>热度</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => handleSelectMaterial(m)}
                  style={{ cursor: 'pointer', backgroundColor: selectedMaterial?.id === m.id ? '#f8f9fa' : 'transparent' }}
                >
                  <td>{m.title}</td>
                  <td>{m.category}</td>
                  <td>{m.type}</td>
                  <td>{m.likes.toLocaleString()}</td>
                  <td>
                    <span className={`badge ${m.used ? 'badge-warning' : 'badge-success'}`}>
                      {m.used ? '已使用' : '未使用'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Panel - Detail */}
      <div className="split-right">
        {selectedMaterial ? (
          <div>
            <div className="detail-section">
              <h3>{selectedMaterial.title}</h3>
            </div>
            <div className="detail-section">
              <div className="detail-label">正文摘要</div>
              <div className="detail-content">{selectedMaterial.content}</div>
            </div>
            <div className="detail-section">
              <div className="detail-label">评论摘要</div>
              <div className="detail-content">
                {selectedMaterial.comments.slice(0, 3).map((c, i) => (
                  <div key={i} style={{ padding: '5px 0', borderBottom: '1px solid #eee' }}>- {c}</div>
                ))}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">用户痛点</div>
              <div className="detail-content">
                {selectedMaterial.painPoints.map((p, i) => (
                  <span key={i} className="badge badge-error" style={{ marginRight: '5px', marginBottom: '5px' }}>{p}</span>
                ))}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">标签</div>
              <div className="detail-content">
                {selectedMaterial.tags.map((t, i) => (
                  <span key={i} className="badge badge-warning" style={{ marginRight: '5px', marginBottom: '5px' }}>{t}</span>
                ))}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">来源</div>
              <div className="detail-content">{selectedMaterial.source}</div>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-text">选择素材查看详情</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MaterialLibrary;