import React, { useState, useEffect } from 'react';

function QualityCheck() {
  const [contents, setContents] = useState([]);
  const [selectedContent, setSelectedContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load QC results on mount
  useEffect(() => {
    loadQCResults();
  }, []);

  const loadQCResults = async () => {
    setLoading(true);
    setError('');
    try {
      if (window.electronAPI) {
        const response = await window.electronAPI.getQCResults();
        if (response.success) {
          setContents(response.data || []);
        } else {
          setError(response.error || '加载失败');
        }
      } else {
        setError('electronAPI 不可用');
      }
    } catch (e) {
      console.error('Load QC results error:', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFix = async (contentId, part) => {
    try {
      if (window.electronAPI) {
        const response = await window.electronAPI.fixContent(contentId, part);
        if (response.success) {
          // Update the content with fixed version
          setContents(contents.map(c =>
            c.id === contentId ? { ...c, ...response.data } : c
          ));
          if (selectedContent?.id === contentId) {
            setSelectedContent({ ...selectedContent, ...response.data });
          }
        }
      }
    } catch (e) {
      console.error('Fix error:', e);
    }
  };

  const handleReQC = async (contentId) => {
    // Re-run quality check
    await loadQCResults();
  };

  const handleApprove = (content) => {
    // Move to pending or update status
    setContents(contents.map(c =>
      c.id === content.id ? { ...c, status: 'approved' } : c
    ));
  };

  const scoreItems = [
    { key: 'titlePrefix', label: '标题前缀重复分' },
    { key: 'titlePattern', label: '标题句式重复分' },
    { key: 'firstSentence', label: '首句重复分' },
    { key: 'bodyStart', label: '正文开头重复分' },
    { key: 'bodySkeleton', label: '正文骨架重复分' },
    { key: 'painPoints', label: '评论痛点重复分' },
    { key: 'reply', label: '评论回复重复分' },
    { key: 'imagePrompt', label: '图片提示词重复分' },
    { key: 'history', label: '历史重复分' }
  ];

  const getScoreColor = (score) => {
    if (score >= 90) return '#2ed573';
    if (score >= 80) return '#ffa502';
    return '#ff4757';
  };

  return (
    <div className="split-layout">
      <div className="split-left">
        {/* Results Table */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">质检结果 ({contents.length})</span>
            <button className="btn btn-secondary" onClick={loadQCResults}>刷新</button>
          </div>
          {loading && <div className="empty-state-text">加载中...</div>}
          {error && <div style={{ color: '#ff4757', padding: '10px' }}>{error}</div>}
          {!loading && !error && contents.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>总评分</th>
                  <th>状态</th>
                  <th>问题</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {contents.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedContent(c)}
                    style={{ cursor: 'pointer', backgroundColor: selectedContent?.id === c.id ? '#f8f9fa' : 'transparent' }}
                  >
                    <td>{c.title}</td>
                    <td>
                      <span style={{ fontWeight: 'bold', color: getScoreColor(c.scores.total) }}>
                        {c.scores.total}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${c.status === 'pass' ? 'badge-success' : 'badge-error'}`}>
                        {c.status === 'pass' ? '通过' : '不通过'}
                      </span>
                    </td>
                    <td>
                      {c.problems.map((p, i) => (
                        <span key={i} style={{ color: '#ff4757', fontSize: '12px' }}>{p}</span>
                      ))}
                    </td>
                    <td>
                      <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '12px' }}>
                        查看
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && !error && contents.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">✅</div>
              <div className="empty-state-text">暂无质检结果</div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Detail */}
      <div className="split-right">
        {selectedContent ? (
          <div>
            <div className="detail-section">
              <h3>{selectedContent.title}</h3>
            </div>
            <div className="detail-section">
              <div className="detail-label">总评分</div>
              <div className="detail-content" style={{ fontSize: '32px', fontWeight: 'bold', color: getScoreColor(selectedContent.scores.total) }}>
                {selectedContent.scores.total}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">各维度分数</div>
              {scoreItems.map((item) => (
                <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #eee' }}>
                  <span>{item.label}</span>
                  <span style={{ fontWeight: 'bold', color: getScoreColor(selectedContent.scores[item.key]) }}>
                    {selectedContent.scores[item.key]}
                  </span>
                </div>
              ))}
            </div>
            {selectedContent.problems.length > 0 && (
              <div className="detail-section">
                <div className="detail-label">问题提示</div>
                <div className="detail-content">
                  {selectedContent.problems.map((p, i) => (
                    <div key={i} style={{ color: '#ff4757', padding: '5px 0' }}>- {p}</div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ marginTop: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => handleFix(selectedContent.id, 'title')}>修标题</button>
              <button className="btn btn-secondary" onClick={() => handleFix(selectedContent.id, 'firstSentence')}>修首句</button>
              <button className="btn btn-secondary" onClick={() => handleFix(selectedContent.id, 'body')}>修正文</button>
              <button className="btn btn-secondary" onClick={() => handleFix(selectedContent.id, 'reply')}>修评论</button>
              <button className="btn btn-secondary" onClick={() => handleFix(selectedContent.id, 'imagePrompt')}>修图片</button>
            </div>
            <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
              <button className="btn btn-primary" onClick={() => handleReQC(selectedContent.id)}>重新质检</button>
              <button className="btn btn-success" onClick={() => handleApprove(selectedContent)}>通过</button>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-text">选择内容查看质检详情</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default QualityCheck;