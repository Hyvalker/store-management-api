import {api} from './api'
import type {SystemNote, CreateSystemNoteRequest, NoteStatus, NoteType} from '../types/systemNote'

export async function getSystemNotes(
    status?: NoteStatus,
    type?: NoteType
): Promise<SystemNote[]> {
    const params: Record<string, string> = {}
    if (status) params.status = status
    if (type) params.type = type

    const response = await api.get<SystemNote[]>('/system-notes', {params})
    return response.data
}

export async function getPendingNotesCount(): Promise<number> {
    const response = await api.get<{count: number}>('/system-notes/pending-count')
    return response.data.count
}

export async function createSystemNote(
    data: CreateSystemNoteRequest
): Promise<SystemNote> {
    const response = await api.post<SystemNote>('/system-notes', data)
    return response.data
}

export async function resolveSystemNote(id: number): Promise<SystemNote> {
    const response = await api.patch<SystemNote>(`/system-notes/${id}/resolve`)
    return response.data
}

export async function reopenSystemNote(id: number): Promise<SystemNote> {
    const response = await api.patch<SystemNote>(`/system-notes/${id}/reopen`)
    return response.data
}

export async function deleteSystemNote(id: number): Promise<void> {
    await api.delete(`/system-notes/${id}`)
}
