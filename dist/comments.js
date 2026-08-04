import { Redis } from "@upstash/redis";
function commentKey(page) {
    return `comments:${page}`;
}
function uuid() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
function createRedis() {
    return new Redis({
        url: process.env.KV_REST_API_URL,
        token: process.env.KV_REST_API_TOKEN,
    });
}
export async function getComments(page) {
    const redis = createRedis();
    const comments = await redis.get(commentKey(page));
    return comments ?? [];
}
export async function getAllComments() {
    const redis = createRedis();
    const keys = await redis.keys("comments:*");
    if (keys.length === 0)
        return [];
    const all = [];
    for (const key of keys) {
        const comments = await redis.get(key);
        if (comments)
            all.push(...comments);
    }
    return all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
export async function addComment(page, author, text, selector, xPercent, yOffset, parentId) {
    const redis = createRedis();
    const comment = {
        id: uuid(),
        page,
        author,
        text,
        selector,
        xPercent,
        yOffset,
        createdAt: new Date().toISOString(),
        parentId,
    };
    const existing = await getComments(page);
    existing.push(comment);
    await redis.set(commentKey(page), existing);
    return comment;
}
export async function clearComments(page) {
    const redis = createRedis();
    if (page) {
        await redis.del(commentKey(page));
        return { cleared: page };
    }
    const keys = await redis.keys("comments:*");
    if (keys.length > 0) {
        await Promise.all(keys.map((k) => redis.del(k)));
    }
    return { cleared: "all", count: keys.length };
}
