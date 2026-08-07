/**
 * Hybrid comment anchoring: CSS selector + text anchor fallback.
 *
 * Resolution order:
 *  1. CSS selector — position relative to matched element
 *  2. Text search — find anchorText in the DOM and position there
 *  3. Orphaned — both failed, caller decides what to show
 */

// ---------------------------------------------------------------------------
// 1. Build a stable CSS selector for an element
// ---------------------------------------------------------------------------

function getStableSelector(el: Element): string {
  // Prefer id
  if (el.id) return `#${CSS.escape(el.id)}`

  const parts: string[] = []
  let current: Element | null = el

  while (current && current !== document.body && current !== document.documentElement) {
    if (current.id) {
      parts.unshift(`#${CSS.escape(current.id)}`)
      break
    }

    let segment = current.tagName.toLowerCase()

    // Add nth-of-type when there are siblings of the same tag
    const parentEl: Element | null = current.parentElement
    if (parentEl) {
      const tag = current.tagName
      const siblings = Array.from(parentEl.children).filter(
        (c) => c.tagName === tag,
      )
      if (siblings.length > 1) {
        const idx = siblings.indexOf(current) + 1
        segment += `:nth-of-type(${idx})`
      }
    }

    parts.unshift(segment)
    current = parentEl
  }

  if (parts.length === 0) return "body"
  // If we didn't hit an id, root the selector from body
  if (!parts[0].startsWith("#")) parts.unshift("body")
  return parts.join(" > ")
}

// ---------------------------------------------------------------------------
// 2. Find the best anchor element near a click
// ---------------------------------------------------------------------------

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "CANVAS"])

function bestAnchorElement(target: Element): Element {
  let el: Element | null = target

  // Walk up to find a meaningful container (has text or an id)
  while (el && el !== document.body) {
    if (SKIP_TAGS.has(el.tagName)) {
      el = el.parentElement
      continue
    }
    // Good anchor: has an id, or is a semantic/block element
    if (
      el.id ||
      /^(SECTION|ARTICLE|MAIN|HEADER|FOOTER|NAV|ASIDE|DIV|P|H[1-6]|LI|TR|TD|TH|FIGURE|BLOCKQUOTE|FORM|FIELDSET|DETAILS)$/.test(
        el.tagName,
      )
    ) {
      return el
    }
    el = el.parentElement
  }
  return document.body
}

// ---------------------------------------------------------------------------
// 3. Capture text near a point
// ---------------------------------------------------------------------------

const CONTEXT_CHARS = 80

export type TextAnchor = {
  anchorText: string // short unique snippet
  anchorTextContext: string // wider surrounding text for disambiguation
}

function captureTextAnchor(el: Element, pageY: number): TextAnchor | null {
  const text = el.textContent
  if (!text || text.trim().length < 4) return null

  // Try to find the text node closest to the click y position
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let bestNode: Text | null = null
  let bestDist = Infinity

  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (!node.textContent?.trim()) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const rect = range.getBoundingClientRect()
    const nodePageY = rect.top + window.scrollY
    const dist = Math.abs(nodePageY + rect.height / 2 - pageY)
    if (dist < bestDist) {
      bestDist = dist
      bestNode = node
    }
  }

  if (!bestNode || !bestNode.textContent?.trim()) return null

  const nodeText = bestNode.textContent.trim()
  // Take up to 50 chars as the anchor snippet
  const anchorText = nodeText.slice(0, 50).trim()

  // Build wider context from the element's full text
  const fullText = text.replace(/\s+/g, " ").trim()
  const idx = fullText.indexOf(anchorText.slice(0, 30))
  const ctxStart = Math.max(0, idx - CONTEXT_CHARS)
  const ctxEnd = Math.min(fullText.length, idx + anchorText.length + CONTEXT_CHARS)
  const anchorTextContext = fullText.slice(ctxStart, ctxEnd).trim()

  return { anchorText, anchorTextContext }
}

// ---------------------------------------------------------------------------
// 4. Capture a full anchor at click time
// ---------------------------------------------------------------------------

export type AnchorData = {
  selector: string
  xPercent: number
  yOffsetWithin: number
  anchorText: string | null
  anchorTextContext: string | null
}

export function captureAnchor(e: MouseEvent): AnchorData {
  const target = e.target as Element
  const anchorEl = bestAnchorElement(target)
  const selector = getStableSelector(anchorEl)
  const rect = anchorEl.getBoundingClientRect()
  const elPageY = rect.top + window.scrollY
  const yOffsetWithin = e.pageY - elPageY
  const bodyWidth = document.body.getBoundingClientRect().width
  const xPercent = Math.round((e.pageX / bodyWidth) * 1000) / 10

  const textAnchor = captureTextAnchor(anchorEl, e.pageY)

  return {
    selector,
    xPercent,
    yOffsetWithin,
    anchorText: textAnchor?.anchorText ?? null,
    anchorTextContext: textAnchor?.anchorTextContext ?? null,
  }
}

// ---------------------------------------------------------------------------
// 5. Resolve an anchor back to a page position
// ---------------------------------------------------------------------------

export type ResolvedPosition = {
  xPercent: number
  pageY: number
  status: "selector" | "text" | "orphaned"
}

function searchTextInDOM(
  anchorText: string,
  anchorTextContext: string | null,
): { pageY: number } | null {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let bestMatch: { pageY: number; score: number } | null = null

  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const content = node.textContent ?? ""
    if (!content.trim()) continue

    const idx = content.indexOf(anchorText.slice(0, 30))
    if (idx === -1) continue

    const range = document.createRange()
    range.setStart(node, idx)
    range.setEnd(node, Math.min(idx + anchorText.length, content.length))
    const rect = range.getBoundingClientRect()
    const pageY = rect.top + window.scrollY

    // Score: prefer matches where context also matches
    let score = 1
    if (anchorTextContext) {
      const parentText = (node.parentElement?.textContent ?? "").replace(/\s+/g, " ")
      if (parentText.includes(anchorTextContext.slice(0, 40))) {
        score = 2
      }
    }

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = { pageY, score }
    }
  }

  return bestMatch
}

export function resolveAnchor(comment: {
  selector: string
  xPercent: number
  yOffsetWithin?: number
  yOffset?: number
  anchorText?: string | null
  anchorTextContext?: string | null
}): ResolvedPosition {
  // 1. Try CSS selector
  if (comment.selector && comment.selector !== "body") {
    try {
      const el = document.querySelector(comment.selector)
      if (el) {
        const rect = el.getBoundingClientRect()
        const pageY = rect.top + window.scrollY + (comment.yOffsetWithin ?? 0)
        return { xPercent: comment.xPercent, pageY, status: "selector" }
      }
    } catch {
      // invalid selector, fall through
    }
  }

  // 2. Try text anchor
  if (comment.anchorText) {
    const found = searchTextInDOM(comment.anchorText, comment.anchorTextContext ?? null)
    if (found) {
      return { xPercent: comment.xPercent, pageY: found.pageY, status: "text" }
    }
  }

  // 3. Fall back to legacy yOffset if present (old comments)
  if (comment.yOffset !== undefined && !comment.yOffsetWithin) {
    return { xPercent: comment.xPercent, pageY: comment.yOffset, status: "orphaned" }
  }

  // Truly orphaned
  return { xPercent: comment.xPercent, pageY: 0, status: "orphaned" }
}
