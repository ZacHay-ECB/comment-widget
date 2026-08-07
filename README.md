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
| `KV_REST_API_URL` | Yes | Upstash Redis REST URL |
| `KV_REST_API_TOKEN` | Yes | Upstash Redis REST token |
| `COMMENT_NAMESPACE` | No | Key prefix to isolate comments per app when sharing one Upstash instance (default: `"default"`) |
| `COMMENT_WEBHOOK_URL` | No | Teams incoming webhook URL for notifications |

## Props

```tsx
<CommentWidget
  accentColor="#16a34a"  // default: green-600
  apiPath="/api/comments" // default
/>
```
