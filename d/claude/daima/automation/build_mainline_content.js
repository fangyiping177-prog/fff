/**
 * 正式主线内容组装器
 * 从最新 normalized 数据中选择可写角度，生成标题/首句/正文/卡片文案
 */

const fs = require('fs');
const path = require('path');

const { extractAngles, selectBestAngle } = require('./extract_content_angle');
const { rewriteToHumanAngle } = require('./rewrite_angle_to_human_phrase');
const { generateNaturalTitle } = require('./angle_driven_title');
const { generateNaturalHook } = require('./angle_driven_hook');
const { generateSceneBasedBody } = require('./angle_driven_body');
const { checkAll } = require('./content_naturalness_check');

function parseArgs(argv) {
    const options = {};
    for (let i = 0; i < argv.length; i++) {
        const key = argv[i];
        const value = argv[i + 1];
        if (key === '--input') {
            options.input = value;
            i++;
        } else if (key === '--output') {
            options.output = value;
            i++;
        } else if (key === '--keyword') {
            options.keyword = value;
            i++;
        }
    }
    return options;
}

function sanitizeFilename(name) {
    return String(name || '')
        .replace(/[<>:"/\\|?*]/g, '_')
        .replace(/\s+/g, '_');
}

function getAllNormalizedFiles() {
    const dirs = [
        path.join(__dirname, 'knowledge-output', 'normalized'),
        path.join(__dirname, '..', 'knowledge-output')
    ];
    const files = [];

    for (const dir of dirs) {
        if (!fs.existsSync(dir)) {
            continue;
        }

        for (const entry of fs.readdirSync(dir)) {
            const fullPath = path.join(dir, entry);
            if (!fs.statSync(fullPath).isFile()) {
                continue;
            }
            if (!entry.endsWith('.json')) {
                continue;
            }
            if (!entry.includes('normalized')) {
                continue;
            }

            files.push({
                fullPath,
                mtimeMs: fs.statSync(fullPath).mtimeMs
            });
        }
    }

    return files.sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function findLatestNormalizedFile(keyword = '') {
    const normalizedFiles = getAllNormalizedFiles();
    if (!keyword) {
        return normalizedFiles[0]?.fullPath || null;
    }

    const keywordPrefix = sanitizeFilename(keyword);
    const matched = normalizedFiles.find(file =>
        path.basename(file.fullPath).includes(keywordPrefix)
    );

    return matched?.fullPath || normalizedFiles[0]?.fullPath || null;
}

function loadNormalizedData(inputPath, keyword) {
    const normalizedPath = inputPath || findLatestNormalizedFile(keyword);
    if (!normalizedPath) {
        throw new Error('未找到可用的 normalized 数据文件');
    }

    const normalizedData = JSON.parse(fs.readFileSync(normalizedPath, 'utf8'));
    return { normalizedPath, normalizedData };
}

function uniqueStrings(items) {
    return [...new Set(items.filter(Boolean).map(item => String(item).trim()).filter(Boolean))];
}

function buildAngleCandidates(normalizedData) {
    const extracted = extractAngles(normalizedData) || [];
    const painPointAngles = (normalizedData.pain_points || []).map((item, index) => ({
        angle_name: `${normalizedData.keyword}角度 ${index + 1}`,
        angle_type: item.category || '经验型',
        core_pain_point: item.question,
        supporting_scene: '',
        supporting_phrase: '',
        priority_score: item.count || 1
    }));

    const merged = [...extracted, ...painPointAngles];
    if (merged.length > 0) {
        return merged;
    }

    return [
        {
            angle_name: `${normalizedData.keyword}真实踩坑`,
            angle_type: '经验型',
            core_pain_point: normalizedData.keyword || '底妆总是不稳',
            supporting_scene: '下午照镜子时发现妆面不对',
            supporting_phrase: '',
            priority_score: 1
        }
    ];
}

function getPrimaryPainPoint(normalizedData, selectedAngle) {
    return (
        selectedAngle?.core_pain_point ||
        normalizedData.pain_points?.[0]?.question ||
        normalizedData.keyword ||
        '底妆总是不稳'
    );
}

function cleanSentence(text) {
    return String(text || '')
        .replace(/[！？!?,，。；;：:]+$/g, '')
        .trim();
}

function splitForCard(text, maxLen = 16) {
    const cleaned = cleanSentence(text).replace(/\s+/g, '');
    if (!cleaned) {
        return [];
    }

    const lines = [];
    for (let i = 0; i < cleaned.length; i += maxLen) {
        lines.push(cleaned.slice(i, i + maxLen));
    }
    return lines;
}

function buildActionSteps(angleType, selectedAngle) {
    const sceneHint = cleanSentence(selectedAngle?.supporting_scene || '');

    if (angleType === '轻反转型') {
        return [
            '妆前别一层层叠太厚',
            '少量多次会更稳一些',
            '等吸收后再继续上妆'
        ];
    }

    if (angleType === '场景型') {
        return [
            '先保留最必要的三步',
            '赶时间也别乱加步骤',
            sceneHint || '重点区域单独处理'
        ];
    }

    if (angleType === '误区型') {
        return [
            '先找真正出问题的步骤',
            '别一不稳就先怪产品',
            '把顺序调对再看结果'
        ];
    }

    return [
        '先别急着频繁换产品',
        '把前面顺序理顺一点',
        sceneHint || '只改最容易出问题那步'
    ];
}

function buildCardMarkdown(humanAngle, selectedAngle, painPoint) {
    const card1Lines = [
        '# 这次最容易踩坑的点',
        `- ${cleanSentence(painPoint)}`,
        `- ${cleanSentence(humanAngle.human_experience_line)}`,
        `- ${cleanSentence(humanAngle.scene_line)}`,
        '---',
        '## 我后来才发现',
        ...splitForCard(humanAngle.rewritten_angle_statement)
    ];

    const steps = buildActionSteps(humanAngle.angle_type, selectedAngle);
    const card2Lines = [
        '# 我后来改的 3 件事',
        ...steps.map(step => `- ${cleanSentence(step)}`),
        '---',
        '## 现在更重要的是',
        ...splitForCard(humanAngle.soft_conclusion)
    ];

    return {
        card01: card1Lines.join('\n'),
        card02: card2Lines.join('\n')
    };
}

function detectSceneBucket(sceneText) {
    const text = String(sceneText || '');
    if (text.includes('早上') || text.includes('出门')) {
        return 'morning';
    }
    if (text.includes('空调') || text.includes('办公室')) {
        return 'office';
    }
    if (text.includes('补妆')) {
        return 'touchup';
    }
    if (text.includes('下午') || text.includes('晚上')) {
        return 'afternoon';
    }
    return 'home';
}

function buildCoverPrompt(normalizedData, selectedAngle, humanAngle) {
    const sceneBucket = detectSceneBucket(
        `${selectedAngle?.supporting_scene || ''} ${humanAngle.scene_line || ''}`
    );

    const scenePrompts = {
        morning: 'in her apartment vanity area before heading out in the morning, half-finished makeup, natural daylight',
        office: 'checking her base makeup in an office restroom or elevator mirror after staying in air conditioning for hours',
        touchup: 'using a compact mirror for a quick touch-up in a cafe or office corner in the afternoon',
        afternoon: 'looking at her makeup in a restroom mirror in the late afternoon after a long day out',
        home: 'at home in soft window light, casual and unposed, everyday lived-in surroundings'
    };

    return [
        'Casual iPhone snapshot of a young Asian woman',
        scenePrompts[sceneBucket],
        'slight T-zone shine, natural skin texture, subtle makeup wear, authentic Xiaohongshu lifestyle feeling',
        'not studio lighting, not overly polished, not commercial, vertical 2:3 composition',
        `topic hint: ${normalizedData.keyword || '夏天油皮底妆'}`,
        `scene hint: ${cleanSentence(selectedAngle?.angle_name || humanAngle.rewritten_angle_statement)}`
    ].join(', ');
}

function generateContentCandidate(painPoint, topic) {
    const humanAngle = rewriteToHumanAngle(painPoint);
    const title = generateNaturalTitle(humanAngle, painPoint);
    const hook = generateNaturalHook(humanAngle, painPoint);
    const body = generateSceneBasedBody(humanAngle, topic);
    const qualityCheck = checkAll(title, hook, body, painPoint);

    return {
        humanAngle,
        title,
        hook,
        body,
        qualityCheck
    };
}

function generateMainlineContent(normalizedData) {
    const topic = normalizedData.keyword || '夏天油皮底妆';
    const angleCandidates = buildAngleCandidates(normalizedData);
    const bestAngle = selectBestAngle(angleCandidates);
    const prioritizedAngles = uniqueStrings([
        bestAngle?.core_pain_point,
        ...angleCandidates.map(item => item.core_pain_point),
        ...((normalizedData.pain_points || []).map(item => item.question)),
        topic
    ]);

    let lastFailure = null;

    for (const painPoint of prioritizedAngles) {
        const selectedAngle = angleCandidates.find(item => item.core_pain_point === painPoint) || bestAngle;

        for (let attempt = 0; attempt < 8; attempt++) {
            const candidate = generateContentCandidate(painPoint, topic);
            if (candidate.qualityCheck.overall !== 'PASS') {
                lastFailure = candidate;
                continue;
            }

            const cards = buildCardMarkdown(candidate.humanAngle, selectedAngle, painPoint);
            return {
                topic,
                normalized_keyword: normalizedData.keyword || topic,
                raw_pain_point: painPoint,
                selected_angle: selectedAngle || null,
                human_angle: candidate.humanAngle,
                title: candidate.title,
                hook: candidate.hook,
                body: candidate.body,
                quality_check: candidate.qualityCheck,
                cover_prompt: buildCoverPrompt(normalizedData, selectedAngle, candidate.humanAngle),
                card_01_markdown: cards.card01,
                card_02_markdown: cards.card02,
                benchmark_hint: {
                    benchmark_title: normalizedData.benchmark_posts?.[0]?.title || '',
                    benchmark_structure: normalizedData.benchmark_posts?.[0]?.structure?.[0] || normalizedData.summary?.top_hook_type || '',
                    benchmark_image_count: normalizedData.summary?.popular_image_count || normalizedData.summary?.avg_image_count || 3
                }
            };
        }
    }

    throw new Error(
        `文案生成未通过自然度检查: ${lastFailure ? JSON.stringify(lastFailure.qualityCheck) : '无可用候选'}`
    );
}

function main() {
    const options = parseArgs(process.argv.slice(2));
    const { normalizedPath, normalizedData } = loadNormalizedData(options.input, options.keyword);
    const content = generateMainlineContent(normalizedData);
    const result = {
        normalized_source_file: normalizedPath,
        ...content
    };

    const output = JSON.stringify(result, null, 2);

    if (options.output) {
        fs.writeFileSync(options.output, output, 'utf8');
    } else {
        process.stdout.write(output);
    }
}

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}

module.exports = {
    buildActionSteps,
    buildCardMarkdown,
    buildCoverPrompt,
    findLatestNormalizedFile,
    generateMainlineContent
};
