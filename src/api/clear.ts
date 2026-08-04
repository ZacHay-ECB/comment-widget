import { NextRequest, NextResponse } from "next/server"
import { clearComments } from "../comments"

export async function DELETE(req: NextRequest) {
  const page = req.nextUrl.searchParams.get("page") ?? undefined
  const result = await clearComments(page)
  return NextResponse.json(result)
}
