import React, { useState, useEffect } from 'react';

function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState({
    module: 'all',
    level: 'all'
  });

  // 模拟日志数据（API 未接通时）
  const mockLogs = [
    { id: '1', time: '2026-04-24 10:30:25', level: 'info', module: 'scrape', message: '开始抓取关键词: 油皮底妆' },
    { id: '2', time: '2026-04-24 10:30:26', level: 'info', module: 'scrape', message: '抓取完成，获得 20 条数据' },
    { id: '3', time: '2026-04-24 10:28:15', level: 'error', module: 'generate', message: '生成失败: API 调用超时' },
    { id: '4', time: '2026-04-24 10:25:10', level: 'info', module: 'qc', message: '质检完成，平均分数 85' },
    { id: '5', time: '2026-04-24 10:20:00', level: 'info', module: 'publish', message: '发布成功: 油皮底妆笔记' },
    { id: '6', time: '2026-04-24 10:15:30', level: 'warn', module: 'scrape', message: '抓取数量低于预期，可能需要更换关键词' },
    { id: '7', time: '2026-04-24 10:10:00', level: 'info', module: 'system', message: '系统启动成功' },
    { id: '8', time: '2026-04-24 09:45:20', level: 'error', module: 'scrape', message: '网络请求失败: 连接被拒绝' }
  ];

  const loadLogs = async () => {
    setLoading(true);
    setError('');

    try {
      if (window.electronAPI) {
        const response = await window.electronAPI.getLogs();
        if (response.success) {
          setLogs(response.data || []);
        } else {
          setError(response.error || '加载失败');
          // 使用模拟数据作为 fallback
          setLogs(mockLogs);
        }
      } else {
        // 使用模拟数据
        setLogs(mockLogs);
      }
    } catch (e) {
      console.error('Load logs error:', e);
      // 使用模拟数据作为 fallback
      setLogs(mockLogs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  // 过滤日志
  const filteredLogs = logs.filter(log => {
    if (filter.module !== 'all' && log.module !== filter.module) return false;
    if (filter.level !== 'all' && log.level !== filter.level) return false;
    return true;
  });

  const getLevelColor = (level) => {
    switch (level) {
      case 'error': return '#ff4757';
      case 'warn': return '#ffa502';
      case 'info': return '#2ed573';
      default: return '#747d8c';
    }
  };

  const copyLog = (log) => {
    const text = `[${log.time}] [${log.level.toUpperCase()}] [${log.module}] ${log.message}`;
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="split-layout">
      <div className="split-left">
        {/* Filters */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">模块</label>
              <select className="form-select" value={filter.module} onChange={(e) => setFilter({ ...filter, module: e.target.value })}>
                <option value="all">全部模块</option>
                <option value="scrape">抓取</option>
                <option value="clean">清洗</option>
                <option value="generate">生成</option>
                <option value="qc">质检</option>
                <option value="publish">发布</option>
                <option value="system">系统</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">级别</label>
              <select className="form-select" value={filter.level} onChange={(e) => setFilter({ ...filter, level: e.target.value })}>
                <option value="all">全部级别</option>
                <option value="error">错误</option>
                <option value="warn">警告</option>
                <option value="info">info</option>
              </select>
            </div>
            <button className="btn btn-secondary" onClick={loadLogs}>刷新</button>
          </div>
        </div>

        {/* Log List */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">日志列表 ({filteredLogs.length})</span>
          </div>
          {loading && <div className="empty-state-text">加载中...</div>}
          {error && <div style={{ color: '#ff4757', padding: '10px' }}>{error}</div>}
          {!loading && filteredLogs.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>级别</th>
                  <th>模块</th>
                  <th>消息</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '12px', color: '#747d8c' }}>{log.time}</td>
                    <td>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        backgroundColor: getLevelColor(log.level),
                        color: '#fff'
                      }}>
                        {log.level}
                      </span>
                    </td>
                    <td>{log.module}</td>
                    <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.message}
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                        onClick={() => copyLog(log)}
                      >
                        复制
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && filteredLogs.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <div className="empty-state-text">暂无日志</div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Detail */}
      <div className="split-right">
        <div className="card">
          <div className="card-header">
            <span className="card-title">日志说明</span>
          </div>
          <div style={{ padding: '15px' }}>
            <div style={{ marginBottom: '15px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>级别说明</div>
              <div style={{ fontSize: '13px', color: '#747d8c' }}>
                <div style={{ color: '#ff4757', marginBottom: '3px' }}>error - 错误: 需要立即处理的问题</div>
                <div style={{ color: '#ffa502', marginBottom: '3px' }}>warn - 警告: 需要注意但不影响运行</div>
                <div style={{ color: '#2ed573', marginBottom: '3px' }}>info - info: 正常操作记录</div>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>模块说明</div>
              <div style={{ fontSize: '13px', color: '#747d8c' }}>
                <div>scrape - 数据抓取模块</div>
                <div>clean - 数据清洗模块</div>
                <div>generate - 内容生成模块</div>
                <div>qc - 质检模块</div>
                <div>publish - 发布模块</div>
                <div>system - 系统模块</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Logs;