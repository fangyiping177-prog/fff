import React, { useState } from 'react';

function Scraping() {
  const [keyword, setKeyword] = useState('');
  const [isScraping, setIsScraping] = useState(false);
  const [scrapeMode, setScrapeMode] = useState('single'); // single, loop, test
  const [results, setResults] = useState([]);
  const [failures, setFailures] = useState([]);

  const handleStartScrape = async () => {
    if (!keyword.trim()) return;
    setIsScraping(true);

    if (window.electronAPI) {
      try {
        await window.electronAPI.startScrape(keyword);
      } catch (e) {
        console.error('Scrape error:', e);
      }
    }

    // Simulate scraping process
    setTimeout(() => {
      setIsScraping(false);
      // Add mock results
      const mockResults = [
        { id: '1', title: '油皮必看！夏天持妆8小时的秘密', likes: 12500, comments: 230 },
        { id: '2', title: '99%的人都不知道的底妆技巧', likes: 8900, comments: 156 },
        { id: '3', title: '早八人5分钟快速出门妆', likes: 6700, comments: 89 },
        { id: '4', title: '控油妆前乳红黑榜', likes: 4500, comments: 67 },
        { id: '5', title: '这样定妆再也不脱妆', likes: 3200, comments: 45 }
      ];
      setResults(mockResults);
    }, 3000);
  };

  const handleStopScrape = async () => {
    setIsScraping(false);
    if (window.electronAPI) {
      await window.electronAPI.stopScrape();
    }
  };

  const mockFailures = [
    { id: '1', url: 'https://www.xiaohongshu.com/explore/xxx', reason: '网络超时', retry: true },
    { id: '2', url: 'https://www.xiaohongshu.com/explore/yyy', reason: '需要登录', retry: false }
  ];

  return (
    <div className="split-layout">
      <div className="split-left">
        {/* Control Panel */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <span className="card-title">抓取控制</span>
          </div>
          <div className="form-group">
            <label className="form-label">关键词</label>
            <input
              type="text"
              className="form-input"
              placeholder="输入搜索关键词，如：油皮底妆"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">抓取模式</label>
            <select className="form-select" value={scrapeMode} onChange={(e) => setScrapeMode(e.target.value)}>
              <option value="single">单次抓取</option>
              <option value="loop">循环抓取</option>
              <option value="test">测试抓取</option>
              <option value="import">导入链接抓取</option>
            </select>
          </div>
          <div className="btn-group">
            {!isScraping ? (
              <button className="btn btn-primary" onClick={handleStartScrape} disabled={!keyword.trim()}>
                开始抓取
              </button>
            ) : (
              <button className="btn btn-danger" onClick={handleStopScrape}>
                停止抓取
              </button>
            )}
            <button className="btn btn-secondary">导入链接</button>
          </div>
          {isScraping && (
            <div style={{ marginTop: '15px', color: '#747d8c' }}>
              正在抓取...
            </div>
          )}
        </div>

        {/* Results Table */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">抓取结果 ({results.length})</span>
            <button className="btn btn-secondary">导出</button>
          </div>
          {results.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>点赞</th>
                  <th>评论</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.id}>
                    <td>{r.title}</td>
                    <td>{r.likes.toLocaleString()}</td>
                    <td>{r.comments}</td>
                    <td>
                      <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '12px' }}>
                        查看
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🔍</div>
              <div className="empty-state-text">暂无抓取结果</div>
              <p style={{ fontSize: '12px', color: '#747d8c', marginTop: '10px' }}>
                输入关键词开始抓取
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Failures */}
      <div className="split-right">
        <div className="card">
          <div className="card-header">
            <span className="card-title">失败记录</span>
          </div>
          {mockFailures.length > 0 ? (
            <div>
              {mockFailures.map((f) => (
                <div key={f.id} style={{ padding: '10px 0', borderBottom: '1px solid #dfe4ea' }}>
                  <div style={{ fontSize: '12px', color: '#ff4757', marginBottom: '5px' }}>{f.reason}</div>
                  <div style={{ fontSize: '12px', color: '#747d8c', marginBottom: '5px', wordBreak: 'break-all' }}>
                    {f.url}
                  </div>
                  {f.retry && (
                    <button className="btn btn-warning" style={{ padding: '2px 8px', fontSize: '12px' }}>
                      重试
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-text">无失败记录</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Scraping;