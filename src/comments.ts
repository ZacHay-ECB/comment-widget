import { Redis } from "@upstash/redis"

export type Comment = {
  id: string
  page: string
  author: string
  text: string
  selector: string
  xPercent: number
  yOffset: number
  createdAt: string
  parentId: string | null
  resolved?: boolean
  resolvedBy?: string
  resolvedAt?: string
  // Hybrid anchoring (v2) — all optional for backward compat with existing comments
  yOffsetWithin?: number
  anchorText?: string | null
  anchorTextContext?: string | null
}

function getNamespace() {
  return process.env.COMMENT_NAMESPACE || "default"
}

function commentKey(page: string) {
  return `comments:${getNamespace()}:${page}`
}

function uuid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function createRedis() {
  return new Redis({
    url: process.env.KV_REST_API_URL!,
    token: process.env.KV_REST_API_TOKEN!,
  })
}

export async function getComments(page: string): Promise<Comment[]> {
  const redis = createRedis()
  const comments = await redis.get<Comment[]>(commentKey(page))
  return comments ?? []
}

export async function getAllComments(): Promise<Comment[]> {
  const redis = createRedis()
  const keys = await redis.keys(`comments:${getNamespace()}:*`)
  if (keys.length === 0) return []
  const all: Comment[] = []
  for (const key of keys) {
    const comments = await redis.get<Comment[]>(key)
    if (comments) all.push(...comments)
  }
  return all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function addComment(
  page: string,
  author: string,
  text: string,
  selector: string,
  xPercent: number,
  yOffset: number,
  parentId: string | null,
  anchorExtra?: {
    yOffsetWithin?: number
    anchorText?: string | null
    anchorTextContext?: string | null
  },
): Promise<Comment> {
  const redis = createRedis()
  const comment: Comment = {
    id: uuid(),
    page,
    author,
    text,
    selector,
    xPercent,
    yOffset,
    createdAt: new Date().toISOString(),
    parentId,
    ...(anchorExtra?.yOffsetWithin !== undefined && { yOffsetWithin: anchorExtra.yOffsetWithin }),
    ...(anchorExtra?.anchorText && { anchorText: anchorExtra.anchorText }),
    ...(anchorExtra?.anchorTextContext && { anchorTextContext: anchorExtra.anchorTextContext }),
  }
  const existing = await getComments(page)
  existing.push(comment)
  await redis.set(commentKey(page), existing)
  return comment
}

export async function resolveComment(page: string, commentId: string, resolved: boolean, resolvedBy?: string): Promise<Comment | null> {
  const redis = createRedis()
  const comments = await getComments(page)
  const comment = comments.find((c) => c.id === commentId)
  if (!comment) return null
  comment.resolved = resolved
  comment.resolvedBy = resolved ? resolvedBy : undefined
  comment.resolvedAt = resolved ? new Date().toISOString() : undefined
  await redis.set(commentKey(page), comments)
  return comment
}

export async function clearComments(page?: string): Promise<{ cleared: string; count?: number }> {
  const redis = createRedis()
  if (page) {
    await redis.del(commentKey(page))
    return { cleared: page }
  }
  const keys = await redis.keys(`comments:${getNamespace()}:*`)
  if (keys.length > 0) {
    await Promise.all(keys.map((k) => redis.del(k)))
  }
  return { cleared: "all", count: keys.length }
}
