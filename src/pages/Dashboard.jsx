import React from 'react';

function Dashboard({ stats, onRefresh, onNavigate }) {
  const defaultStats = {
    todayScrape: 0,
    todayClean: 0,
    todayStored: 0,
    todayGenerate: 0,
    pendingPublish: 0,
    publishedToday: 0
  };

  const s = stats || defaultStats;
  const modules = stats?.modules || {
    scrape: 'idle',
    clean: 'idle',
    generate: 'idle',
    qc: 'idle',
    publish: 'idle'
  };

  const moduleList = [
    { key: 'scrape', name: '抓取', status: modules.scrape },
    { key: 'clean', name: '清洗', status: modules.clean },
    { key: 'generate', name: '生成', status: modules.generate },
    { key: 'qc', name: '质检', status: modules.qc },
    { key: 'publish', name: '发布', status: modules.publish }
  ];

  const recentTasks = [
    { id: 1, title: '抓取任务：油皮底妆', time: '10:30:25', status: 'completed' },
    { id: 2, title: '生成任务：3篇内容', time: '10:25:10', status: 'completed' },
    { id: 3, title: '发布任务：2篇笔记', time: '10:20:00', status: 'completed' },
    { id: 4, title: '抓取任务：护肤心得', time: '09:45:30', status: 'completed' }
  ];

  return (
    <div>
      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{s.todayScrape}</div>
          <div className="stat-label">今日抓取</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{s.todayClean}</div>
          <div className="stat-label">今日清洗</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{s.todayStored}</div>
          <div className="stat-label">今日入库</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{s.todayGenerate}</div>
          <div className="stat-label">今日生成</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{s.pendingPublish}</div>
          <div className="stat-label">待发布</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{s.publishedToday}</div>
          <div className="stat-label">已发布</div>
        </div>
      </div>

      {/* Module Status */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="card-header">
          <span className="card-title">模块状态</span>
          <button className="btn btn-secondary" onClick={onRefresh}>刷新</button>
        </div>
        <div className="module-status">
          {moduleList.map((m) => (
            <div key={m.key} className="module-card">
              <div className={`module-status-dot ${m.status}`}></div>
              <div className="module-info">
                <h3>{m.name}</h3>
                <span style={{ fontSize: '12px', color: '#747d8c' }}>{m.status === 'running' ? '运行中' : m.status === 'error' ? '异常' : '空闲'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="card-header">
          <span className="card-title">快捷操作</span>
        </div>
        <div className="quick-actions">
          <button className="btn btn-primary" onClick={() => onNavigate && onNavigate('scraping')}>开始抓取</button>
          <button className="btn btn-primary" onClick={() => onNavigate && onNavigate('generation')}>开始生成</button>
          <button className="btn btn-secondary" onClick={() => onNavigate && onNavigate('publishing')}>打开待发布</button>
          <button className="btn btn-secondary" onClick={() => onNavigate && onNavigate('logs')}>查看日志</button>
          <button className="btn btn-secondary">系统设置</button>
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">最近任务</span>
        </div>
        <div className="task-list">
          {recentTasks.map((task) => (
            <div key={task.id} className="task-item">
              <div className="task-info">
                <div className="task-title">{task.title}</div>
                <div className="task-time">{task.time}</div>
              </div>
              <span className="badge badge-success">已完成</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;