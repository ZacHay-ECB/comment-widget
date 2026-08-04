import { NextRequest, NextResponse } from "next/server";
export declare function GET(req: NextRequest): Promise<NextResponse<{
    error: string;
}> | NextResponse<import("../comments").Comment[]>>;
export declare function POST(req: NextRequest): Promise<NextResponse<{
    error: string;
}> | NextResponse<import("../comments").Comment>>;
//# sourceMappingURL=comments.d.ts.map