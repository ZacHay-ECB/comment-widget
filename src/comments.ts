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

function uuid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

/**
 * Where comments are kept. Each page's comments are one list, stored and replaced whole.
 * `update` reads the list, applies the change and writes it back, unless the change returns
 * null, which means nothing changed. The Firestore store does that in a transaction, so two
 * people commenting on the same page at once both land.
 */
type Store = {
  read(page: string): Promise<Comment[]>
  readAll(): Promise<Comment[][]>
  update<T>(page: string, change: (comments: Comment[]) => T): Promise<T>
  clear(page?: string): Promise<number>
}

// --- Upstash Redis (the default): one key per page, `comments:<namespace>:<page>` ---

async function redisStore(): Promise<Store> {
  const { Redis } = await import("@upstash/redis")
  const redis = new Redis({
    url: process.env.KV_REST_API_URL!,
    token: process.env.KV_REST_API_TOKEN!,
  })
  const key = (page: string) => `comments:${getNamespace()}:${page}`
  const read = async (page: string) => (await redis.get<Comment[]>(key(page))) ?? []
  const allKeys = () => redis.keys(`comments:${getNamespace()}:*`)

  return {
    read,
    async readAll() {
      const keys = await allKeys()
      return Promise.all(keys.map(async (k) => (await redis.get<Comment[]>(k)) ?? []))
    },
    async update(page, change) {
      const comments = await read(page)
      const result = change(comments)
      if (result !== null) await redis.set(key(page), comments)
      return result
    },
    async clear(page) {
      if (page) {
        await redis.del(key(page))
        return 1
      }
      const keys = await allKeys()
      if (keys.length > 0) await Promise.all(keys.map((k) => redis.del(k)))
      return keys.length
    },
  }
}

// --- Firestore: one document per page in the `comments` collection ---
//
// The document holds the same list Redis holds under its key, plus the namespace and page so
// they can be queried. Document IDs cannot contain "/", so the ID is the Redis key's
// `<namespace>:<page>` URL-encoded. Credentials come from the environment (on Cloud Run, the
// service's own account), so there is nothing to configure beyond COMMENT_STORE.

let firestore: import("@google-cloud/firestore").Firestore | undefined

async function firestoreStore(): Promise<Store> {
  if (!firestore) {
    const { Firestore } = await import("@google-cloud/firestore")
    // resolveComment clears fields by setting them to undefined, which Firestore otherwise rejects.
    firestore = new Firestore({ ignoreUndefinedProperties: true })
  }
  const db = firestore
  const collection = db.collection("comments")
  const doc = (page: string) => collection.doc(encodeURIComponent(`${getNamespace()}:${page}`))
  const inNamespace = () => collection.where("namespace", "==", getNamespace())

  return {
    async read(page) {
      const snap = await doc(page).get()
      return (snap.get("comments") as Comment[] | undefined) ?? []
    },
    async readAll() {
      const snap = await inNamespace().get()
      return snap.docs.map((d) => (d.get("comments") as Comment[] | undefined) ?? [])
    },
    update(page, change) {
      return db.runTransaction(async (tx) => {
        const ref = doc(page)
        const snap = await tx.get(ref)
        const comments = (snap.get("comments") as Comment[] | undefined) ?? []
        const result = change(comments)
        if (result !== null) tx.set(ref, { namespace: getNamespace(), page, comments })
        return result
      })
    },
    async clear(page) {
      if (page) {
        await doc(page).delete()
        return 1
      }
      const snap = await inNamespace().get()
      await Promise.all(snap.docs.map((d) => d.ref.delete()))
      return snap.size
    },
  }
}

/** COMMENT_STORE=firestore uses Firestore; anything else uses Upstash Redis, as before. */
function store(): Promise<Store> {
  return process.env.COMMENT_STORE === "firestore" ? firestoreStore() : redisStore()
}

export async function getComments(page: string): Promise<Comment[]> {
  return (await store()).read(page)
}

export async function getAllComments(): Promise<Comment[]> {
  const all = (await (await store()).readAll()).flat()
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
  await (await store()).update(page, (comments) => comments.push(comment))
  return comment
}

export async function resolveComment(page: string, commentId: string, resolved: boolean, resolvedBy?: string): Promise<Comment | null> {
  return (await store()).update(page, (comments) => {
    const comment = comments.find((c) => c.id === commentId)
    if (!comment) return null
    comment.resolved = resolved
    comment.resolvedBy = resolved ? resolvedBy : undefined
    comment.resolvedAt = resolved ? new Date().toISOString() : undefined
    return comment
  })
}

export async function clearComments(page?: string): Promise<{ cleared: string; count?: number }> {
  const count = await (await store()).clear(page)
  return page ? { cleared: page } : { cleared: "all", count }
}
