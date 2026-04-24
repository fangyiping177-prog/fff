import React, { useState, useRef } from 'react';

function Scraping() {
  const [keyword, setKeyword] = useState('');
  const [isScraping, setIsScraping] = useState(false);
  const [scrapeMode, setScrapeMode] = useState('single');
  const [results, setResults] = useState([]);
  const [failures, setFailures] = useState([]);
  const [error, setError] = useState('');
  const scrapeTimerRef = useRef(null);

  const handleStartScrape = async () => {
    if (!keyword.trim()) return;
    setIsScraping(true);
    setError('');
    setResults([]);

    try {
      if (window.electronAPI) {
        const response = await window.electronAPI.startScrape({ keyword, mode: scrapeMode, limit: 20 });
        if (response.success) {
          setResults(response.data?.results || []);
        } else {
          setError(response.error || '抓取失败');
        }
      } else {
        setError('electronAPI 不可用');
      }
    } catch (e) {
      console.error('Scrape error:', e);
      setError(e.message || '抓取失败');
    } finally {
      setIsScraping(false);
    }
  };

  const handleStopScrape = async () => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.stopScrape();
      }
    } catch (e) {
      console.error('Stop scrape error:', e);
    } finally {
      setIsScraping(false);
    }
  };

  const handleExport = () => {
    const csv = results.map(r => `${r.title},${r.likes}`).join('\n');
    const blob = new Blob([`标题,点赞\n${csv}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${keyword}-抓取结果.csv`;
    a.click();
  };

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
              onKeyDown={(e) => e.key === 'Enter' && handleStartScrape()}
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
            <div style={{ marginTop: '15px', color: '#2ed573' }}>
              正在抓取 "{keyword}"...
            </div>
          )}
          {error && (
            <div style={{ marginTop: '15px', color: '#ff4757' }}>
              {error}
            </div>
          )}
        </div>

        {/* Results Table */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">抓取结果 ({results.length})</span>
            {results.length > 0 && (
              <button className="btn btn-secondary" onClick={handleExport}>导出</button>
            )}
          </div>
          {results.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>点赞</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    <td>{r.title}</td>
                    <td>{r.likes?.toLocaleString() || '-'}</td>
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
              <div className="empty-state-text">
                {isScraping ? '正在抓取中...' : '暂无抓取结果'}
              </div>
              <p style={{ fontSize: '12px', color: '#747d8c', marginTop: '10px' }}>
                输入关键词，点击"开始抓取"
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Failures */}
      <div className="split-right">
        <div className="card">
          <div className="card-header">
            <span className="card-title">失败记录 ({failures.length})</span>
          </div>
          {failures.length > 0 ? (
            <div>
              {failures.map((f) => (
                <div key={f.id} style={{ padding: '10px 0', borderBottom: '1px solid #dfe4ea' }}>
                  <div style={{ fontSize: '12px', color: '#ff4757', marginBottom: '5px' }}>{f.reason}</div>
                  <div style={{ fontSize: '12px', color: '#747d8c', wordBreak: 'break-all' }}>
                    {f.url}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-text" style={{ fontSize: '14px' }}>无失败记录</div>
            </div>
          )}
        </div>

        {/* API Status */}
        <div className="card" style={{ marginTop: '20px' }}>
          <div className="card-header">
            <span className="card-title">API 状态</span>
          </div>
          <div style={{ fontSize: '12px', color: '#747d8c' }}>
            服务地址: http://localhost:18070
          </div>
        </div>
      </div>
    </div>
  );
}

export default Scraping;