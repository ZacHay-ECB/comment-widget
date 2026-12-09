import { NextRequest, NextResponse } from "next/server"
import { getComments, addComment, resolveComment } from "../comments"

export async function GET(req: NextRequest) {
  const page = req.nextUrl.searchParams.get("page")
  if (!page) return NextResponse.json({ error: "page required" }, { status: 400 })
  const comments = await getComments(page)
  return NextResponse.json(comments)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { page, author, text, selector, xPercent, yOffset, parentId, yOffsetWithin, anchorText, anchorTextContext } = body

  if (!page || !author || !text) {
    return NextResponse.json({ error: "page, author, text required" }, { status: 400 })
  }

  const comment = await addComment(
    page,
    author,
    text,
    selector ?? "body",
    xPercent ?? 50,
    yOffset ?? 0,
    parentId ?? null,
    { yOffsetWithin, anchorText, anchorTextContext },
  )

  // Fire webhook notification if configured
  const webhookUrl = process.env.COMMENT_WEBHOOK_URL
  if (webhookUrl) {
    const isReply = !!parentId
    const siteUrl = process.env.COMMENT_SITE_URL
      ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000")
    const pageUrl = `${siteUrl}${page}`
    const timestamp = new Date().toLocaleString("en-GB", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    })

    const card = {
      type: "message",
      attachments: [
        {
          contentType: "application/vnd.microsoft.card.adaptive",
          contentUrl: null,
          content: {
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            type: "AdaptiveCard",
            version: "1.4",
            body: [
              {
                type: "ColumnSet",
                columns: [
                  {
                    type: "Column",
                    width: "auto",
                    items: [{ type: "TextBlock", text: isReply ? "\uD83D\uDCAC" : "\uD83D\uDCCC", size: "Large" }],
                    verticalContentAlignment: "Center",
                  },
                  {
                    type: "Column",
                    width: "stretch",
                    items: [
                      {
                        type: "TextBlock",
                        text: isReply ? "New reply on prototype" : "New comment on prototype",
                        weight: "Bolder",
                        size: "Medium",
                        wrap: true,
                      },
                      {
                        type: "TextBlock",
                        text: `[${page}](${pageUrl})`,
                        size: "Small",
                        color: "Accent",
                        spacing: "None",
                      },
                    ],
                  },
                ],
              },
              {
                type: "Container",
                style: "emphasis",
                bleed: true,
                items: [{ type: "TextBlock", text: `"${text}"`, wrap: true, size: "Medium" }],
                spacing: "Medium",
                padding: { top: "Default", bottom: "Default", left: "Default", right: "Default" },
              },
              {
                type: "FactSet",
                facts: [
                  { title: "From", value: author },
                  { title: "Page", value: page },
                  { title: "Time", value: timestamp },
                  ...(isReply ? [{ title: "Type", value: "Reply to thread" }] : []),
                ],
                spacing: "Medium",
              },
            ],
            actions: [{ type: "Action.OpenUrl", title: "Open page", url: pageUrl }],
          },
        },
      ],
    }

    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(card),
    }).catch(() => {})
  }

  return NextResponse.json(comment)
}

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const { page, commentId, resolved, resolvedBy } = body

  if (!page || !commentId || typeof resolved !== "boolean") {
    return NextResponse.json({ error: "page, commentId, resolved required" }, { status: 400 })
  }

  const comment = await resolveComment(page, commentId, resolved, resolvedBy)
  if (!comment) {
    return NextResponse.json({ error: "comment not found" }, { status: 404 })
  }

  return NextResponse.json(comment)
}
