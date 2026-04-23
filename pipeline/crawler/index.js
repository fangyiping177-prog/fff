/**
 * Pipeline Crawler Module
 * 持续抓取 - 抓笔记详情 - 抓评论 - 基础链接去重
 * 支持使用已保存的登录状态
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');

// 配置
const CONFIG = {
    baseUrl: 'https://www.xiaohongshu.com',
    apiUrl: 'https://edith.xiaohongshu.com',
    rateLimit: 2000,
    maxRetries: 3,
    timeout: 30000
};

const COOKIE_FILE = path.join(__dirname, 'data', 'db', 'xhs_cookies.json');

// 读取保存的登录状态
function loadCookies() {
    if (fs.existsSync(COOKIE_FILE)) {
        try {
            const data = JSON.parse(fs.readFileSync(COOKIE_FILE, 'utf8'));
            return data.cookies || [];
        } catch (e) {
            console.warn('读取Cookie失败:', e.message);
        }
    }
    return [];
}

// 赛道配置
const CATEGORIES = {
    'beauty': { name: '美妆护肤', searchKeywords: ['护肤', '彩妆', '粉底', '口红', '面霜'] },
    'fashion': { name: '穿搭饰品', searchKeywords: ['穿搭', '衣服', '裙子', '裤子'] },
    'home': { name: '家居日用', searchKeywords: ['家居', '收纳', '餐具', '四件套'] },
    'digital': { name: '数码家电', searchKeywords: ['手机', '电脑', '耳机', '平板'] },
    'food': { name: '食品零食', searchKeywords: ['零食', '速食', '早餐', '零食推荐'] },
    'life': { name: '生活方式', searchKeywords: ['生活', '日常', '租房', '独居'] }
};

/**
 * 基础链接去重
 */
function initDedupe(crawlerDir) {
    const cacheFile = path.join(crawlerDir, 'url_cache.json');
    let cache = new Set();

    if (fs.existsSync(cacheFile)) {
        try {
            const data = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
            cache = new Set(data);
        } catch (e) {
            cache = new Set();
        }
    }

    return {
        has: (url) => cache.has(url),
        add: (url) => {
            cache.add(url);
            fs.writeFileSync(cacheFile, JSON.stringify([...cache], null, 2), 'utf8');
        },
        size: () => cache.size
    };
}

/**
 * 搜索笔记
 */
async function searchNotes(keyword, category, limit = 20) {
    const results = [];
    const seen = new Set();
    const cookies = loadCookies();

    try {
        const searchUrl = `${CONFIG.apiUrl}/api/sns/web/v2/search/notes`;

        const resp = await axios.get(searchUrl, {
            params: {
                keyword,
                page_size: limit,
                sort: 'general',
                note_type: 0
            },
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Cookie': cookies.map(c => `${c.name}=${c.value}`).join('; '),
                'Referer': 'https://www.xiaohongshu.com/'
            },
            timeout: CONFIG.timeout
        });

        if (resp.data?.data?.items) {
            for (const item of resp.data.data.items) {
                const note = item.note || {};
                const noteId = note.note_id || note.id;

                if (noteId && !seen.has(noteId)) {
                    seen.add(noteId);
                    results.push({
                        note_id: noteId,
                        title: note.title || '',
                        desc: note.desc || '',
                        user: note.user?.user_nickname || '',
                        user_id: note.user?.user_id || '',
                        likes: note.liked_count || 0,
                        collected: note.collected_count || 0,
                        comments: note.comment_count || 0,
                        shares: note.share_count || 0,
                        tags: note.tag_list || [],
                        category,
                        source_keyword: keyword,
                        create_time: note.time || Date.now(),
                        raw_url: `${CONFIG.baseUrl}/discovery/item/${noteId}`
                    });
                }
            }
        }
    } catch (e) {
        console.error(`搜索失败 ${keyword}:`, e.message);
    }

    return results;
}

/**
 * 获取笔记详情
 */
async function getNoteDetail(noteId) {
    const cookies = loadCookies();

    try {
        const url = `${CONFIG.apiUrl}/api/sns/web/v1/note/${noteId}`;

        const resp = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Cookie': cookies.map(c => `${c.name}=${c.value}`).join('; '),
                'Referer': 'https://www.xiaohongshu.com/'
            },
            timeout: CONFIG.timeout
        });

        if (resp.data?.data) {
            const note = resp.data.data;
            return {
                note_id: noteId,
                title: note.title || '',
                desc: note.desc || '',
                content: note.description || '',
                images: (note.image_list || []).map(img => img.url || img.url_default),
                user: note.user?.user_nickname || '',
                user_id: note.user?.user_id || '',
                likes: note.liked_count || 0,
                collects: note.collected_count || 0,
                comments: note.comment_count || 0,
                shares: note.share_count || 0,
                create_time: note.create_time || Date.now(),
                raw_url: `${CONFIG.baseUrl}/discovery/item/${noteId}`
            };
        }
    } catch (e) {
        console.error(`获取笔记详情失败 ${noteId}:`, e.message);
    }
    return null;
}

/**
 * 获取评论
 */
async function getComments(noteId, limit = 50) {
    const comments = [];
    const cookies = loadCookies();

    try {
        const url = `${CONFIG.apiUrl}/api/sns/web/v2/comment/page`;

        const resp = await axios.get(url, {
            params: {
                note_id: noteId,
                top_id: noteId,
                page_size: limit,
                cursor: ''
            },
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Cookie': cookies.map(c => `${c.name}=${c.value}`).join('; '),
                'Referer': 'https://www.xiaohongshu.com/'
            },
            timeout: CONFIG.timeout
        });

        if (resp.data?.data?.comments) {
            for (const c of resp.data.data.comments) {
                const commentItem = {
                    comment_id: c.comment_id || c.id,
                    user: c.user?.user_nickname || c.user_nickname || '',
                    user_id: c.user?.user_id || '',
                    content: c.content || '',
                    likes: c.liked_count || c.likes || 0,
                    create_time: c.create_time || Date.now(),
                    replies: []
                };

                if (c.replies && c.replies.length > 0) {
                    for (const r of c.replies) {
                        commentItem.replies.push({
                            comment_id: r.comment_id || r.id,
                            user: r.user?.user_nickname || r.user_nickname || '',
                            content: r.content || '',
                            likes: r.liked_count || r.likes || 0
                        });
                    }
                }

                comments.push(commentItem);
            }
        }
    } catch (e) {
        console.error(`获取评论失败 ${noteId}:`, e.message);
    }

    return comments;
}

/**
 * 循环抓取
 */
async function crawlLoop(crawlerDir, options = {}) {
    const { maxNotes = 50, categories = ['beauty'] } = options;

    const dedupe = initDedupe(crawlerDir);
    const allNotes = [];

    console.log('===============================================');
    console.log('开始循环抓取');
    console.log(`目标: ${maxNotes} 篇笔记`);
    console.log(`赛道: ${categories.join(', ')}`);
    console.log('===============================================\n');

    for (const cat of categories) {
        const catConfig = CATEGORIES[cat];
        if (!catConfig) continue;

        console.log(`\n【${catConfig.name}】开始抓取...`);

        for (const keyword of catConfig.searchKeywords) {
            console.log(`  关键词: ${keyword}`);

            const notes = await searchNotes(keyword, cat, Math.ceil(maxNotes / 3));

            let newCount = 0;
            for (const note of notes) {
                if (!dedupe.has(note.note_id)) {
                    dedupe.add(note.note_id);
                    allNotes.push(note);
                    newCount++;
                }
            }

            console.log(`    新增: ${newCount} 篇`);

            await new Promise(r => setTimeout(r, CONFIG.rateLimit));

            if (allNotes.length >= maxNotes) break;
        }

        if (allNotes.length >= maxNotes) break;
    }

    console.log(`\n===============================================`);
    console.log(`抓取完成: ${allNotes.length} 篇笔记`);
    console.log(`去重后: ${dedupe.size()} 篇`);
    console.log('===============================================');

    return allNotes;
}

/**
 * 批量抓取详情和评论
 */
async function crawlDetails(crawlerDir, notes, options = {}) {
    const { fetchDetail = true, fetchComments = true, maxComments = 30 } = options;

    const results = [];

    console.log(`\n===============================================`);
    console.log(`开始抓取详情和评论 (${notes.length} 篇)`);
    console.log('===============================================\n');

    for (let i = 0; i < notes.length; i++) {
        const note = notes[i];

        console.log(`[${i+1}/${notes.length}] ${note.note_id}...`);

        let detail = {
            ...note,
            detail_fetched: false,
            comments_fetched: false
        };

        if (fetchDetail) {
            const fullDetail = await getNoteDetail(note.note_id);
            if (fullDetail) {
                detail = { ...detail, ...fullDetail, detail_fetched: true };
            }
            await new Promise(r => setTimeout(r, CONFIG.rateLimit));
        }

        if (fetchComments && detail.detail_fetched) {
            const comments = await getComments(note.note_id, maxComments);
            detail.comments = comments;
            detail.comments_fetched = true;
            await new Promise(r => setTimeout(r, CONFIG.rateLimit));
        }

        results.push(detail);
    }

    console.log(`\n===============================================`);
    console.log(`详情抓取完成`);
    console.log('===============================================');

    return results;
}

// 导出
module.exports = {
    CONFIG,
    CATEGORIES,
    initDedupe,
    searchNotes,
    getNoteDetail,
    getComments,
    crawlLoop,
    crawlDetails
};

if (require.main === module) {
    console.log('Crawler Module Ready');
}