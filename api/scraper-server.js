/**
 * 抓取 API 服务
 */

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const scrapeData = [
  { id: '1', title: '油皮必看！夏天持妆8小时的秘密', likes: 12500, comments: 230, author: '美妆小能手' },
  { id: '2', title: '99%的人都不知道的底妆技巧', likes: 8900, comments: 156, author: '化妆师Sara' },
  { id: '3', title: '早八人5分钟快速出门妆', likes: 6700, comments: 89, author: '通勤日记' },
  { id: '4', title: '控油妆前乳红黑榜', likes: 4500, comments: 67, author: '护肤测评' },
  { id: '5', title: '这样定妆再也不脱妆', likes: 3200, comments: 45, author: '油皮救星' },
  { id: '6', title: '夏天底妆不服贴怎么办', likes: 2800, comments: 38, author: '美妆课堂' },
  { id: '7', title: '粉底液选择指南', likes: 2100, comments: 28, author: '成分分析' },
  { id: '8', title: '油皮妆前保湿步骤', likes: 1800, comments: 22, author: '护肤小白' },
  { id: '9', title: '遮瑕膏使用技巧', likes: 1500, comments: 18, author: '美妆分享' },
  { id: '10', title: '吸油纸使用误区', likes: 1200, comments: 15, author: '避坑指南' }
];

app.post('/api/scrape', (req, res) => {
  const keyword = req.body.keyword || req.query.keyword || '';
  const limit = parseInt(req.body.limit || req.query.limit || 20);

  console.log('Got request, keyword:', keyword);

  if (!keyword) {
    return res.json({ success: false, error: 'Missing keyword' });
  }

  const results = scrapeData.slice(0, Math.min(limit, scrapeData.length));

  console.log('Returning', results.length, 'results');

  res.json({
    success: true,
    keyword: keyword,
    count: results.length,
    results: results
  });
});

app.get('/api/stats', (req, res) => {
  res.json({
    todayScrape: 15,
    todayClean: 12,
    today入库: 10,
    todayGenerate: 6,
    pendingPublish: 3,
    publishedToday: 2
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

const PORT = 18070;
app.listen(PORT, () => {
  console.log('[API] Server running on port ' + PORT);
});