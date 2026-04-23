/**
 * Pipeline Clean Module
 */

const fs = require('fs');
const path = require('path');

/**
 * Clean text
 */
function cleanText(text) {
    if (!text) return '';
    let cleaned = String(text);
    cleaned = cleaned.replace(/[\n\r]+/g, ' ').trim();
    return cleaned;
}

/**
 * Check if empty
 */
function isEmpty(note) {
    if (!note.title && !note.desc && !note.content) return true;
    const content = note.title || note.desc || note.content || '';
    if (content.length < 5) return true;
    return false;
}

/**
 * Clean note
 */
function cleanNote(note) {
    return {
        note_id: note.note_id || '',
        title: cleanText(note.title || ''),
        desc: cleanText(note.desc || ''),
        content: cleanText(note.content || ''),
        images: (note.images || []).filter(Boolean),
        user: cleanText(note.user || ''),
        user_id: note.user_id || '',
        likes: Number(note.likes) || 0,
        collects: Number(note.collects) || 0,
        comments: Number(note.comments) || 0,
        shares: Number(note.shares) || 0,
        tags: (note.tags || []).map(t => cleanText(t)).filter(Boolean),
        category: note.category || '',
        source_keyword: note.source_keyword || '',
        create_time: note.create_time || Date.now(),
        raw_url: note.raw_url || '',
        clean_time: Date.now()
    };
}

/**
 * Clean comment
 */
function cleanComment(comment) {
    return {
        comment_id: comment.comment_id || '',
        user: cleanText(comment.user || ''),
        user_id: comment.user_id || '',
        content: cleanText(comment.content || ''),
        likes: Number(comment.likes) || 0,
        create_time: comment.create_time || Date.now(),
        replies: (comment.replies || []).map(r => cleanComment(r)).filter(c => c.content)
    };
}

/**
 * Deduplicate notes
 */
function deduplicateNotes(notes) {
    const seen = new Set();
    const unique = [];
    for (const note of notes) {
        if (!note.note_id) continue;
        if (seen.has(note.note_id)) continue;
        seen.add(note.note_id);
        unique.push(note);
    }
    return unique;
}

/**
 * Batch clean
 */
function cleanBatch(rawNotes) {
    console.log('===============================================');
    console.log('清洗数据');
    console.log(`原始: ${rawNotes.length} 篇`);
    console.log('===============================================\n');

    let cleaned = rawNotes.map(cleanNote);
    cleaned = cleaned.filter(n => !isEmpty(n));
    console.log(`去空后: ${cleaned.length}`);

    cleaned = deduplicateNotes(cleaned);
    console.log(`去重后: ${cleaned.length}`);

    for (const note of cleaned) {
        if (note.comments_list && note.comments_list.length > 0) {
            note.comments_list = note.comments_list.map(cleanComment).filter(c => c.content);
        }
    }

    console.log(`清洗完成: ${cleaned.length}`);

    return cleaned;
}

module.exports = {
    cleanText,
    isEmpty,
    cleanNote,
    cleanComment,
    deduplicateNotes,
    cleanBatch
};

if (require.main === module) {
    console.log('Clean Module Ready');
}