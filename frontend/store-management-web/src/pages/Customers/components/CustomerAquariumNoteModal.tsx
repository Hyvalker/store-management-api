import React from 'react'
import { BookOpen } from 'lucide-react'
import type { Aquarium, AquariumNote } from '../../../types/aquarium'

interface CustomerAquariumNoteModalProps {
    isOpen: boolean
    editingNote: AquariumNote | null
    selectedAquarium: Aquarium | null
    noteDate: string
    setNoteDate: (val: string) => void
    noteTitle: string
    setNoteTitle: (val: string) => void
    noteContent: string
    setNoteContent: (val: string) => void
    submittingNote: boolean
    onClose: () => void
    onSubmit: (e: React.FormEvent) => void
}

export const CustomerAquariumNoteModal: React.FC<CustomerAquariumNoteModalProps> = ({
    isOpen,
    editingNote,
    selectedAquarium,
    noteDate,
    setNoteDate,
    noteTitle,
    setNoteTitle,
    noteContent,
    setNoteContent,
    submittingNote,
    onClose,
    onSubmit,
}) => {
    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-sky-600" />
                            <span>
                                {editingNote ? 'Editar Anotação do Caderno' : 'Nova Anotação no Caderno'}
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-500">
                            Aquário: {selectedAquarium?.name}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                        Fechar
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4 text-xs">
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Data e Hora da Anotação *
                        </label>
                        <input
                            type="datetime-local"
                            required
                            value={noteDate}
                            onChange={(e) => setNoteDate(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-mono font-medium"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Título / Assunto (Opcional)
                        </label>
                        <input
                            type="text"
                            value={noteTitle}
                            onChange={(e) => setNoteTitle(e.target.value)}
                            placeholder="Ex: Troca de carvão ativado, Adição de Palhaço Picasso, Manutenção na bomba..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Conteúdo da Anotação / Observações Gerais *
                        </label>
                        <textarea
                            rows={5}
                            required
                            value={noteContent}
                            onChange={(e) => setNoteContent(e.target.value)}
                            placeholder="Escreva livremente qualquer relato, manutenção realizada, orientações passadas ao cliente ou eventos no aquário..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium resize-none leading-relaxed"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={submittingNote}
                            className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold disabled:opacity-50"
                        >
                            {submittingNote ? 'Salvando...' : 'Salvar Anotação'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
