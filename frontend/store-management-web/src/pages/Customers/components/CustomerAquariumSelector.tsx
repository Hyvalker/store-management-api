import {Fish, Plus, Edit3, Trash2, Check} from 'lucide-react'
import type {Aquarium} from '../../../types/aquarium'

interface CustomerAquariumSelectorProps {
    aquariums: Aquarium[]
    selectedAquarium: Aquarium | null
    onSelectAquarium: (aq: Aquarium) => void
    onCreateAquarium: () => void
    onEditAquarium: (aq: Aquarium) => void
    onDeleteAquarium: (aqId: number) => void
    isAdmin: boolean
}

export function CustomerAquariumSelector({
    aquariums,
    selectedAquarium,
    onSelectAquarium,
    onCreateAquarium,
    onEditAquarium,
    onDeleteAquarium,
    isAdmin,
}: CustomerAquariumSelectorProps) {
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                    <Fish className="h-4 w-4 text-sky-600" />
                    <span>Aquários do Cliente ({aquariums.length})</span>
                </div>

                <button
                    type="button"
                    onClick={onCreateAquarium}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Cadastrar Novo Aquário</span>
                </button>
            </div>

            {aquariums.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
                    <Fish className="h-10 w-10 text-slate-400 mx-auto" />
                    <div>
                        <p className="text-sm font-bold text-slate-800">
                            Nenhum aquário cadastrado para este cliente.
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            Cadastre o primeiro aquário para começar a registrar medições de água e diagnósticos.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onCreateAquarium}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-xl text-xs font-bold hover:bg-sky-700 transition-colors cursor-pointer"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Cadastrar Primeiro Aquário</span>
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {aquariums.map((aq) => {
                        const isSelected = selectedAquarium?.id === aq.id
                        return (
                            <div
                                key={aq.id}
                                onClick={() => onSelectAquarium(aq)}
                                className={`p-4 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                                    isSelected
                                        ? 'bg-sky-50/80 border-sky-500 ring-2 ring-sky-200 shadow-xs'
                                        : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50'
                                }`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                                aq.type === 'MARINE'
                                                    ? 'bg-sky-100 text-sky-800'
                                                    : 'bg-emerald-100 text-emerald-800'
                                            }`}
                                        >
                                            {aq.type === 'MARINE' ? 'Marinho Reef' : 'Água Doce'}
                                        </span>

                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onEditAquarium(aq)
                                                }}
                                                className="p-1 text-slate-400 hover:text-sky-600 rounded-md transition-colors cursor-pointer"
                                                title="Editar aquário"
                                            >
                                                <Edit3 className="h-3.5 w-3.5" />
                                            </button>
                                            {isAdmin && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        onDeleteAquarium(aq.id)
                                                    }}
                                                    className="p-1 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
                                                    title="Excluir aquário"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="font-bold text-sm text-slate-900 leading-tight">
                                            {aq.name}
                                        </h3>
                                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                                            {aq.volumeLiters ? `${aq.volumeLiters} Litros` : 'Volume não informado'}
                                        </p>
                                    </div>

                                    {aq.description && (
                                        <p className="text-[11px] text-slate-600 line-clamp-2 bg-slate-50/70 p-2 rounded-lg border border-slate-100">
                                            {aq.description}
                                        </p>
                                    )}
                                </div>

                                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                                    <div className="flex items-center gap-2 text-slate-500 font-medium">
                                        <span>{aq.testsCount} {aq.testsCount === 1 ? 'medição' : 'medições'}</span>
                                        <span>•</span>
                                        <span>{aq.notesCount || 0} {(aq.notesCount || 0) === 1 ? 'anotação' : 'anotações'}</span>
                                    </div>
                                    {isSelected && (
                                        <span className="font-bold text-sky-700 flex items-center gap-1">
                                            <span>Visualizando</span>
                                            <Check className="h-3 w-3" />
                                        </span>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
export default CustomerAquariumSelector
