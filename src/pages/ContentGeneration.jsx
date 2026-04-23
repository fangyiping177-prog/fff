import React, { useState } from 'react';

function ContentGeneration() {
  const [options, setOptions] = useState({
    track: '底妆',
    contentType: '踩坑分享',
    targetCrowd: '油皮上班族女生',
    count: 3,
    enableDedup: true,
    enablePainPoints: true,
    autoQC: true
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContents, setGeneratedContents] = useState([]);
  const [selectedContent, setSelectedContent] = useState(null);

  const handleGenerate = async () => {
    setIsGenerating(true);

    // Simulate generation
    setTimeout(() => {
      const mockContents = [
        {
          id: '1',
          title: '油皮别再这样化妆了！难怪你一直脱妆',
          firstSentence: '作为资深油皮，我已经和脱妆斗争了5年...',
          content: '姐妹们！我终于找到了油皮不脱妆的方法！',
          painPoints: ['控油不够', '脱妆快', '需要补妆'],
          replySuggestions: ['同油皮+1', '用的什么产品', '求链接'],
          imagePrompt: '一张油皮女生对着镜子化妆的场景，背景是浴室/化妆桌',
          used: false
        },
        {
          id: '2',
          title: '99%的人都不知道的底妆技巧',
          firstSentence: '很多人化妆第一步就错了...',
          content: '今天来分享一个99%的人都不知道的技巧...',
          painPoints: ['手法不对', '不服帖'],
          replySuggestions: ['学到了', '试试'],
          imagePrompt: '女生在化底妆的特写，手法专业',
          used: false
        }
      ];
      setGeneratedContents(mockContents);
      setSelectedContent(mockContents[0]);
      setIsGenerating(false);
    }, 3000);
  };

  const handleSave = (content) => {
    setGeneratedContents(generatedContents.map(c =>
      c.id === content.id ? { ...c, used: true } : c
    ));
  };

  return (
    <div className="split-layout">
      <div className="split-left">
        {/* Options Panel */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <span className="card-title">生成选项</span>
          </div>
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: '1 1 150px' }}>
              <label className="form-label">赛道</label>
              <select className="form-select" value={options.track} onChange={(e) => setOptions({ ...options, track: e.target.value })}>
                <option value="底妆">底妆</option>
                <option value="护肤">护肤</option>
                <option value="彩妆">彩妆</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: '1 1 150px' }}>
              <label className="form-label">内容类型</label>
              <select className="form-select" value={options.contentType} onChange={(e) => setOptions({ ...options, contentType: e.target.value })}>
                <option value="踩坑分享">踩坑分享</option>
                <option value="教程分享">教程分享</option>
                <option value="好物推荐">好物推荐</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: '1 1 200px' }}>
              <label className="form-label">目标人群</label>
              <select className="form-select" value={options.targetCrowd} onChange={(e) => setOptions({ ...options, targetCrowd: e.target.value })}>
                <option value="油皮上班族��生">油皮上班族女生</option>
                <option value="学生党">学生党</option>
                <option value="新手小白">新手小白</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: '1 1 100px' }}>
              <label className="form-label">生成数量</label>
              <input type="number" className="form-input" value={options.count} onChange={(e) => setOptions({ ...options, count: parseInt(e.target.value) })} />
            </div>
          </div>
          <div style={{ marginTop: '15px' }}>
            <label style={{ marginRight: '15px' }}>
              <input type="checkbox" checked={options.enableDedup} onChange={(e) => setOptions({ ...options, enableDedup: e.target.checked })} />
              去重
            </label>
            <label style={{ marginRight: '15px' }}>
              <input type="checkbox" checked={options.enablePainPoints} onChange={(e) => setOptions({ ...options, enablePainPoints: e.target.checked })} />
              评论痛点
            </label>
            <label>
              <input type="checkbox" checked={options.autoQC} onChange={(e) => setOptions({ ...options, autoQC: e.target.checked })} />
              自动质检
            </label>
          </div>
          <div style={{ marginTop: '15px' }}>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating ? '生成中...' : '开始生成'}
            </button>
          </div>
        </div>

        {/* Results List */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">生成结果 ({generatedContents.length})</span>
          </div>
          {generatedContents.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>首句</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {generatedContents.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedContent(c)}
                    style={{ cursor: 'pointer', backgroundColor: selectedContent?.id === c.id ? '#f8f9fa' : 'transparent' }}
                  >
                    <td>{c.title}</td>
                    <td>{c.firstSentence.substring(0, 20)}...</td>
                    <td>
                      <span className={`badge ${c.used ? 'badge-warning' : 'badge-success'}`}>
                        {c.used ? '已使用' : '待使用'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '12px' }}
                        onClick={(e) => { e.stopPropagation(); setSelectedContent(c); }}>
                        查看
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">✏️</div>
              <div className="empty-state-text">暂无生成结果</div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Detail */}
      <div className="split-right">
        {selectedContent ? (
          <div>
            <div className="detail-section">
              <div className="detail-label">标题</div>
              <div className="detail-content">{selectedContent.title}</div>
            </div>
            <div className="detail-section">
              <div className="detail-label">首句</div>
              <div className="detail-content">{selectedContent.firstSentence}</div>
            </div>
            <div className="detail-section">
              <div className="detail-label">正文</div>
              <div className="detail-content">{selectedContent.content}</div>
            </div>
            <div className="detail-section">
              <div className="detail-label">评论痛点</div>
              <div className="detail-content">
                {selectedContent.painPoints.map((p, i) => (
                  <span key={i} className="badge badge-error" style={{ marginRight: '5px', marginBottom: '5px' }}>{p}</span>
                ))}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">评论回复建议</div>
              <div className="detail-content">
                {selectedContent.replySuggestions.map((r, i) => (
                  <div key={i} style={{ padding: '3px 0' }}>- {r}</div>
                ))}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">图片提示词</div>
              <div className="detail-content">{selectedContent.imagePrompt}</div>
            </div>
            <div style={{ marginTop: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary">只重写标题</button>
              <button className="btn btn-secondary">只重写首句</button>
              <button className="btn btn-secondary">只重写正文</button>
            </div>
            <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
              <button className="btn btn-primary" onClick={() => handleSave(selectedContent)}>保存到草稿</button>
              <button className="btn btn-success">进入待发布</button>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">✏️</div>
            <div className="empty-state-text">选择内容查看详情</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ContentGeneration;