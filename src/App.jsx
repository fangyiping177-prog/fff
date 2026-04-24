import React, { useState, useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import Scraping from './pages/Scraping';
import MaterialLibrary from './pages/MaterialLibrary';
import ContentGeneration from './pages/ContentGeneration';
import QualityCheck from './pages/QualityCheck';
import Publishing from './pages/Publishing';
import Logs from './pages/Logs';

const pages = {
  dashboard: { title: '首页总览', icon: '📊' },
  scraping: { title: '数据抓取', icon: '🔍' },
  library: { title: '素材库', icon: '📁' },
  generation: { title: '内容生成', icon: '✏️' },
  qc: { title: '质检中心', icon: '✅' },
  publishing: { title: '发布中心', icon: '📤' },
  logs: { title: '日志中心', icon: '📝' }
};

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    // Load initial stats
    loadStats();
  }, []);

  const loadStats = async () => {
    if (window.electronAPI) {
      try {
        const data = await window.electronAPI.getSystemStats();
        setStats(data);
      } catch (e) {
        console.error('Failed to load stats:', e);
      }
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard stats={stats} onRefresh={loadStats} onNavigate={setCurrentPage} />;
      case 'scraping':
        return <Scraping />;
      case 'library':
        return <MaterialLibrary />;
      case 'generation':
        return <ContentGeneration />;
      case 'qc':
        return <QualityCheck />;
      case 'publishing':
        return <Publishing />;
      case 'logs':
        return <Logs />;
      default:
        return <Dashboard stats={stats} onRefresh={loadStats} onNavigate={setCurrentPage} />;
    }
  };

  return (
    <div className="app-container">
      {/* Left Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>XHS自动发布</h1>
        </div>
        <div className="sidebar-menu">
          {Object.entries(pages).map(([key, { title, icon }]) => (
            <div
              key={key}
              className={`menu-item ${currentPage === key ? 'active' : ''}`}
              onClick={() => setCurrentPage(key)}
            >
              <span className="menu-item-icon">{icon}</span>
              <span>{title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="header">
          <h2>{pages[currentPage]?.title}</h2>
          <div className="header-actions">
            <span style={{ fontSize: '12px', color: '#747d8c' }}>
              {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
            </span>
          </div>
        </div>
        <div className="content-area">
          {renderPage()}
        </div>
      </div>
    </div>
  );
}

export default App;