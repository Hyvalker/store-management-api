export type NoteType = 'MISSING_PHOTO' | 'SUGGESTION' | 'BUG_REPORT' | 'GENERAL'

export type NoteStatus = 'PENDING' | 'RESOLVED' | 'ARCHIVED'

export interface SystemNote {
    id: number
    type: NoteType
    title: string
    content?: string | null
    status: NoteStatus
    productId?: number | null
    productName?: string | null
    authorName?: string | null
    createdAt: string
    resolvedAt?: string | null
    resolvedBy?: string | null
}

export interface CreateSystemNoteRequest {
    type: NoteType
    title: string
    content?: string
    productId?: number
    productName?: string
    authorName?: string
}
