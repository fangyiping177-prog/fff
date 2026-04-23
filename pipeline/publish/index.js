/**
 * Pipeline Publish Module
 * 放入待发布队列 - 发布执行 - 发布结果回写
 */

const fs = require('fs');
const path = require('path');

const db = require('../db');

/**
 * 发布模式
 */
const PUBLISH_MODES = {
    AUTO: 'auto',
    QUEUE: 'queue'
};

/**
 * 放入待发布队列
 */
function addToQueue(post, options = {}) {
    const { mode = PUBLISH_MODES.QUEUE } = options;

    // 组装发布数据
    const queueItem = {
        post_id: post.note_id || `gen_${Date.now()}`,

        // 内容
        title: post.title,
        hook: post.hook,
        body: post.body,
        comment_content: post.comment_content,
        reply_suggestions: post.reply_suggestions,
        cover_prompt: post.cover_prompt,

        // 元数据
        category: post.category,
        content_type: post.content_type,
        crowd_tags: post.crowd_tags || [],

        // 来源
        source_note_id: post.note_id,
        generate_time: post.generate_time,

        // 状态
        status: 'pending',
        publish_mode: mode,

        // 时间
        queue_time: Date.now()
    };

    if (mode === PUBLISH_MODES.AUTO) {
        // 直接发布
        console.log('直接发布模式');
        return executePublish(queueItem);
    }

    // 放入队列
    db.insertQueue(queueItem);
    console.log(`已放入待发布队列: ${post.title?.substring(0, 20)}...`);

    return { success: true, mode: 'queued', post_id: queueItem.post_id };
}

/**
 * 执行发布
 */
async function executePublish(queueItem) {
    console.log('===============================================');
    console.log('执行发布');
    console.log(`标题: ${queueItem.title}`);
    console.log('===============================================\n');

    // 这里需要实际的 MCP 发布
    // 目前先模拟
    try {
        const result = {
            success: true,
            post_id: queueItem.post_id,
            xhs_url: `https://www.xiaohongshu.com/explore/${queueItem.post_id}`,
            publish_time: Date.now(),
            error: null
        };

        console.log('发布成功!');
        console.log(`小红书链接: ${result.xhs_url}`);

        // 回写发布结果
        await updatePublishResult(queueItem.post_id, result);

        return result;
    } catch (e) {
        console.error('发布失败:', e.message);

        const result = {
            success: false,
            post_id: queueItem.post_id,
            xhs_url: null,
            publish_time: Date.now(),
            error: e.message
        };

        await updatePublishResult(queueItem.post_id, result);

        return result;
    }
}

/**
 * 更新发布结果
 */
async function updatePublishResult(postId, result) {
    const queue = db.readDB('publish_queue');

    const idx = queue.findIndex(p => p.post_id === postId);
    if (idx >= 0) {
        queue[idx] = {
            ...queue[idx],
            status: result.success ? 'published' : 'failed',
            xhs_url: result.xhs_url,
            publish_time: result.publish_time,
            error: result.error,
            result_update_time: Date.now(),
            // 追加状态链
            status_chain: [...(queue[idx].status_chain || []), result.success ? '已发布' : '发布失败']
        };

        db.writeDB('publish_queue', queue);

        // 更新历史记忆
        if (result.success) {
            const post = queue[idx];
            const historyEntry = {
                title: post.title,
                title_prefix: post.title?.substring(0, 4),
                hook: post.hook,
                body_summary: post.body?.substring(0, 50),
                image_prompt: post.cover_prompt,
                category: post.category,
                content_type: post.content_type,
                publish_time: result.publish_time,
                xhs_url: result.xhs_url,
                post_id: postId
            };

            // 写入历史记忆库
            db.insertHistory(historyEntry);

            // 更新状态总账
            db.updateState(postId, {
                status: 'published',
                publish_time: result.publish_time,
                xhs_url: result.xhs_url
            });

            console.log(`发布结果已回流: ${post.title?.substring(0, 20)}...`);
        }
    }
}

/**
 * 获取待发布队列
 */
function getPendingQueue() {
    return db.getPublishQueue();
}

/**
 * 批量发布
 */
async function batchPublish(queueItems) {
    const results = [];

    console.log('===============================================');
    console.log(`批量发布 ${queueItems.length} 篇`);
    console.log('===============================================\n');

    for (let i = 0; i < queueItems.length; i++) {
        const item = queueItems[i];
        console.log(`\n[${i+1}/${queueItems.length}]`);

        const result = await executePublish(item);
        results.push(result);

        // 间隔
        await new Promise(r => setTimeout(r, 2000));
    }

    const successCount = results.filter(r => r.success).length;
    console.log(`\n===============================================`);
    console.log(`批量发布完成: ${successCount}/${queueItems.length} 成功`);
    console.log('===============================================');

    return results;
}

// 导出
module.exports = {
    PUBLISH_MODES,
    addToQueue,
    executePublish,
    updatePublishResult,
    getPendingQueue,
    batchPublish
};

if (require.main === module) {
    console.log('Publish Module Ready');
}