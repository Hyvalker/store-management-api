import {BookOpen, Plus, Calendar, Check, Copy, Edit3, Trash2} from 'lucide-react'
import type {AquariumNote} from '../../../types/aquarium'

interface CustomerAquariumNotesTabProps {
    notes: AquariumNote[]
    loadingNotes: boolean
    copiedNoteId: number | null
    onCopyNote: (note: AquariumNote) => void
    onEditNote: (note: AquariumNote) => void
    onDeleteNote: (noteId: number) => void
    onCreateNote: () => void
}

export function CustomerAquariumNotesTab({
    notes,
    loadingNotes,
    copiedNoteId,
    onCopyNote,
    onEditNote,
    onDeleteNote,
    onCreateNote,
}: CustomerAquariumNotesTabProps) {
    if (loadingNotes) {
        return (
            <div className="py-12 text-center text-xs text-slate-400">
                Carregando anotações do diário...
            </div>
        )
    }

    if (notes.length === 0) {
        return (
            <div className="py-12 text-center space-y-3">
                <BookOpen className="h-8 w-8 text-slate-300 mx-auto" />
                <div>
                    <p className="text-xs font-semibold text-slate-700">
                        Nenhuma anotação geral registrada para este aquário ainda.
                    </p>
                    <p className="text-[11px] text-slate-400 max-w-md mx-auto mt-1">
                        Use este espaço como um caderno de bordo para registrar manutenções preventivas, troca de lâmpadas/mídias, introdução de novos peixes e corais, relatos do cliente ou qualquer observação do dia a dia.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onCreateNote}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 text-white rounded-xl text-xs font-bold hover:bg-sky-700 transition-colors shadow-xs cursor-pointer"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Escrever Primeira Anotação</span>
                </button>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {notes.map((n) => {
                const formattedDate = new Date(n.noteDate).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })

                return (
                    <div
                        key={n.id}
                        className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white transition-all space-y-3 shadow-xs"
                    >
                        {/* Note Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                                <Calendar className="h-4 w-4 text-sky-600" />
                                <span className="text-xs font-bold text-slate-900 font-mono">
                                    {formattedDate}
                                </span>
                                {n.authorName && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                                        Por: {n.authorName}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => onCopyNote(n)}
                                    className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer"
                                    title="Copiar anotação para área de transferência / WhatsApp"
                                >
                                    {copiedNoteId === n.id ? (
                                        <>
                                            <Check className="h-3.5 w-3.5 text-sky-600" />
                                            <span>Copiado!</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5" />
                                            <span>Copiar p/ WhatsApp</span>
                                        </>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onEditNote(n)}
                                    className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Editar anotação"
                                >
                                    <Edit3 className="h-3.5 w-3.5" />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDeleteNote(n.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Excluir anotação"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>

                        {/* Note Title if present */}
                        {n.title && (
                            <h4 className="font-bold text-sm text-slate-900">
                                {n.title}
                            </h4>
                        )}

                        {/* Note Body */}
                        <div className="p-3.5 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                            {n.content}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
export default CustomerAquariumNotesTab
