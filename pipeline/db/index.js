/**
 * Pipeline DB Module
 * 数据库初始化和操作
 */

const fs = require('fs');
const path = require('path');

// 数据库配置
const DB_CONFIG = {
    baseDir: 'D:/claude/xhs-auto/pipeline/data/db',
    files: {
        raw_master: 'raw_master.db',
        beauty: 'beauty.db',
        fashion: 'fashion.db',
        home: 'home.db',
        digital: 'digital.db',
        food: 'food.db',
        life: 'life.db',
        generated_content: 'generated_content.db',
        publish_queue: 'publish_queue.db',
        history_memory: 'history_memory.db',
        pipeline_state: 'pipeline_state.db'
    }
};

/**
 * 初始化数据库目录
 */
function initDB() {
    const baseDir = DB_CONFIG.baseDir;

    if (!fs.existsSync(baseDir)) {
        fs.mkdirSync(baseDir, { recursive: true });
        console.log(`创建数据库目录: ${baseDir}`);
    }

    // 确保每个数据库文件存在
    for (const name of Object.values(DB_CONFIG.files)) {
        const dbPath = path.join(baseDir, name);
        if (!fs.existsSync(dbPath)) {
            fs.writeFileSync(dbPath, JSON.stringify({ version: 1, created: Date.now(), data: [] }, null, 2), 'utf8');
            console.log(`创建数据库: ${name}`);
        }
    }

    console.log('数据库初始化完成\n');
}

/**
 * 读取数据库
 */
function readDB(name) {
    const dbPath = path.join(DB_CONFIG.baseDir, DB_CONFIG.files[name]);
    if (!fs.existsSync(dbPath)) {
        return [];
    }
    try {
        const data = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        return data.data || [];
    } catch (e) {
        return [];
    }
}

/**
 * 写入数据库
 */
function writeDB(name, data) {
    const dbPath = path.join(DB_CONFIG.baseDir, DB_CONFIG.files[name]);

    // 读取现有数据
    let existing = {};
    if (fs.existsSync(dbPath)) {
        try {
            existing = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        } catch (e) {
            existing = { version: 1, created: Date.now(), data: [] };
        }
    }

    // 更新数据
    existing.data = data;
    existing.updated = Date.now();

    fs.writeFileSync(dbPath, JSON.stringify(existing, null, 2), 'utf8');
}

/**
 * 追加数据
 */
function appendDB(name, newData) {
    const data = readDB(name);

    // 检查是否已存在
    const existingIds = new Set(data.map(d => d.note_id || d.id));
    for (const item of newData) {
        if (!existingIds.has(item.note_id || item.id)) {
            data.push(item);
        }
    }

    writeDB(name, data);
    console.log(`写入 ${name}: ${newData.length} 条新数据`);
}

/**
 * 原始数据入库
 */
function insertRaw(rawNotes) {
    appendDB('raw_master', rawNotes);
}

/**
 * 分类数据入库
 */
function insertClassified(notes) {
    // 按赛道分库
    const byCategory = {};

    for (const note of notes) {
        const cat = note.category_tier || 'life';
        if (!byCategory[cat]) byCategory[cat] = [];
        byCategory[cat].push(note);
    }

    // 写入各分类库
    for (const [cat, data] of Object.entries(byCategory)) {
        if (DB_CONFIG.files[cat]) {
            appendDB(cat, data);
        }
    }

    console.log(`分类入库完成`);
}

/**
 * 生成结果入库
 */
function insertGenerated(generated) {
    appendDB('generated_content', [generated]);
    console.log(`生成结果入库: ${generated.note_id || 'new'}`);
}

/**
 * 发布队列入库
 */
function insertQueue(post) {
    const queue = readDB('publish_queue');

    // 生成唯一ID
    const postId = post.post_id || post.note_id || `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    queue.push({
        post_id: postId,
        ...post,
        status: 'pending',
        queue_time: Date.now(),
        // 状态链
        status_chain: ['generated', '质检通过', '入队列']
    });

    writeDB('publish_queue', queue);
    console.log(`进入发布队列: ${post.title?.substring(0, 20)}... (ID: ${postId})`);

    // 更新状态总账
    updateState(postId, {
        status: 'in_queue',
        title: post.title,
        queue_time: Date.now()
    });
}

/**
 * 历史记忆入库
 */
function insertHistory(post) {
    const history = readDB('history_memory');

    history.push({
        title: post.title?.substring(0, 50),
        title_prefix: post.title?.substring(0, 4),
        hook: post.hook?.substring(0, 30),
        body_summary: post.body?.substring(0, 50),
        image_prompt: post.image_prompt?.substring(0, 50),
        category: post.category,
        content_type: post.content_type,
        publish_time: post.publish_time || Date.now(),
        likes: post.likes || 0,
        collects: post.collects || 0,
        comments: post.comments || 0
    });

    // 只保留最近1000条
    if (history.length > 1000) {
        history.splice(0, history.length - 1000);
    }

    writeDB('history_memory', history);
    console.log(`历史记忆更新: ${post.title?.substring(0, 20)}...`);
}

/**
 * 状态总账更新 - 完整状态链
 * 抓取 → 清洗 → 分类 → 入库 → 被选中 → 生成 → 质检 → 入队列 → 发布/待审核 → 回流
 */
function updateState(noteId, state) {
    const states = readDB('pipeline_state');

    // 更新或新增
    const idx = states.findIndex(s => s.note_id === noteId);
    if (idx >= 0) {
        states[idx] = {
            ...states[idx],
            ...state,
            update_time: Date.now(),
            // 完整状态链
            ...(state.status && { current_status: state.status })
        };
    } else {
        states.push({
            note_id: noteId,
            ...state,
            create_time: Date.now(),
            update_time: Date.now(),
            // 完整状态链
            status_chain: ['created'],
            current_status: state.status || 'created'
        });
    }

    // 追加状态链
    if (state.status) {
        const existing = states[states.findIndex(s => s.note_id === noteId)];
        if (existing && existing.status_chain) {
            if (!existing.status_chain.includes(state.status)) {
                existing.status_chain.push(state.status);
            }
        }
    }

    writeDB('pipeline_state', states);
    console.log(`状态更新: ${noteId} -> ${state.status}, 链: ${states.find(s => s.note_id === noteId)?.status_chain?.join(' → ')}`);
}

/**
 * 批量更新状态
 */
function batchUpdateState(notes, status) {
    for (const note of notes) {
        const noteId = note.note_id || note.id || `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        updateState(noteId, {
            status,
            count: 1,
            timestamp: Date.now()
        });
    }
}

/**
 * 获取可用素材包
 */
function getMaterialPackage(category, options = {}) {
    const { minValue = 'low', contentTypes = [] } = options;

    // 读取分类库
    const notes = readDB(category);

    // 过滤可用
    const available = notes.filter(n => {
        if (n.value_tier === 'review') return false;
        if (n.value_tier === 'low' && minValue === 'high') return false;
        if (contentTypes.length > 0 && !contentTypes.includes(n.content_type)) return false;
        return true;
    });

    if (available.length === 0) {
        return null;
    }

    // 返回权重最高的
    const sorted = available.sort((a, b) => (b.likes || 0) - (a.likes || 0));

    return sorted[0];
}

/**
 * 获取历史记忆（用于去重）
 */
function getHistoryMemory() {
    return readDB('history_memory');
}

/**
 * 获取待发布队列
 */
function getPublishQueue() {
    return readDB('publish_queue').filter(p => p.status === 'pending');
}

// 导出
module.exports = {
    DB_CONFIG,
    initDB,
    readDB,
    writeDB,
    appendDB,
    insertRaw,
    insertClassified,
    insertGenerated,
    insertQueue,
    insertHistory,
    updateState,
    batchUpdateState,
    getMaterialPackage,
    getHistoryMemory,
    getPublishQueue
};

if (require.main === module) {
    initDB();
    console.log('DB Module Ready');
}