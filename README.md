# comment-widget

Drop-in commenting overlay for Next.js apps. Click anywhere on a page to leave a pinned comment. Threaded replies, author persistence via localStorage, and optional Teams webhook notifications.

## Setup

### 1. Install

```sh
npm install ZacHay-ECB/comment-widget
```

### 2. Add the Tailwind source directive

The widget uses Tailwind utility classes. Because Tailwind v4 doesn't scan `node_modules` by default, you **must** add a `@source` directive to your CSS file so the widget's classes get generated:

```css
/* app/globals.css */
@import "tailwindcss";
@source "../node_modules/comment-widget/dist";
```

> **Without this line the widget will render in the DOM but be invisible** — the Tailwind classes won't be in your CSS output.

The path is relative to the CSS file. If your CSS file is at the project root rather than in `app/`, use `./node_modules/comment-widget/dist` instead.

### 3. Mount the widget

```tsx
// app/layout.tsx
import { Suspense } from "react";
import { CommentWidget } from "comment-widget";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Suspense fallback={null}>
          <CommentWidget />
        </Suspense>
      </body>
    </html>
  );
}
```

### 4. Wire up the API routes

```ts
// app/api/comments/route.ts
export { GET, POST, PATCH } from "comment-widget/api/comments"

// app/api/comments/clear/route.ts
export { DELETE } from "comment-widget/api/clear"
```

### 5. Environment variables

| Variable | Required | Description |
|---|---|---|
| `COMMENT_STORE` | No | `firestore` to keep comments in Firestore; anything else (the default) uses Upstash Redis |
| `KV_REST_API_URL` | With Redis | Upstash Redis REST URL |
| `KV_REST_API_TOKEN` | With Redis | Upstash Redis REST token |
| `COMMENT_NAMESPACE` | No | Keeps each app's comments apart when several share one store (default: `"default"`) |
| `COMMENT_WEBHOOK_URL` | No | Teams incoming webhook URL for notifications |
| `COMMENT_SITE_URL` | No | The site's public address, including any base path, for the "Open page" link in notifications. Falls back to the Vercel production URL, then `NEXT_PUBLIC_SITE_URL` |

### Storage

Install the client for the store you use: `@upstash/redis` for Redis, `@google-cloud/firestore`
for Firestore. Both are optional peer dependencies.

**Redis** keeps each page's comments under `comments:<namespace>:<page>`.

**Firestore** keeps them in the `comments` collection, one document per page, with fields
`namespace`, `page` and `comments` (the same list Redis holds). The document ID is
`<namespace>:<page>` URL-encoded, because IDs cannot contain `/`. It authenticates with the
environment's Google credentials — on Cloud Run, the service's own account, which needs the
Cloud Datastore User role. Writes are transactions, so simultaneous comments on one page all
land. If the app is built by Next, add `@google-cloud/firestore` to `serverExternalPackages`.

`page` is the path from `usePathname()`, which leaves out any Next `basePath`. If the app sits
under a base path, pass `apiPath` with it included (e.g. `"/docs/api/comments"`).

## Props

```tsx
<CommentWidget
  accentColor="#16a34a"  // default: green-600
  apiPath="/api/comments" // default
/>
```
