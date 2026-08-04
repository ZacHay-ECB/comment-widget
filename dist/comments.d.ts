export type Comment = {
    id: string;
    page: string;
    author: string;
    text: string;
    selector: string;
    xPercent: number;
    yOffset: number;
    createdAt: string;
    parentId: string | null;
};
export declare function getComments(page: string): Promise<Comment[]>;
export declare function getAllComments(): Promise<Comment[]>;
export declare function addComment(page: string, author: string, text: string, selector: string, xPercent: number, yOffset: number, parentId: string | null): Promise<Comment>;
export declare function clearComments(page?: string): Promise<{
    cleared: string;
    count?: number;
}>;
//# sourceMappingURL=comments.d.ts.map