import {Fish} from 'lucide-react'
import type {Aquarium, AquariumType} from '../../../types/aquarium'

interface CustomerAquariumModalProps {
    isOpen: boolean
    editingAquarium: Aquarium | null
    aqName: string
    setAqName: (name: string) => void
    aqType: AquariumType
    setAqType: (type: AquariumType) => void
    aqVolume: string
    setAqVolume: (vol: string) => void
    aqDescription: string
    setAqDescription: (desc: string) => void
    submitting: boolean
    onClose: () => void
    onSubmit: (e: React.FormEvent) => void
}

export function CustomerAquariumModal({
    isOpen,
    editingAquarium,
    aqName,
    setAqName,
    aqType,
    setAqType,
    aqVolume,
    setAqVolume,
    aqDescription,
    setAqDescription,
    submitting,
    onClose,
    onSubmit,
}: CustomerAquariumModalProps) {
    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                        <Fish className="h-4 w-4 text-sky-600" />
                        <span>{editingAquarium ? 'Editar Aquário' : 'Novo Aquário do Cliente'}</span>
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                    >
                        Fechar
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4 text-xs">
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Nome / Identificação do Aquário *
                        </label>
                        <input
                            type="text"
                            required
                            value={aqName}
                            onChange={(e) => setAqName(e.target.value)}
                            placeholder="Ex: Reef Principal da Sala, Nano Betta do Quarto..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Tipo de Aquário
                            </label>
                            <select
                                value={aqType}
                                onChange={(e) => setAqType(e.target.value as AquariumType)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium"
                            >
                                <option value="MARINE">Marinho (Reef/Fish Only)</option>
                                <option value="FRESHWATER">Água Doce (Plantado/Comunitário)</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Volume em Litros
                            </label>
                            <input
                                type="number"
                                step="1"
                                min="1"
                                value={aqVolume}
                                onChange={(e) => setAqVolume(e.target.value)}
                                placeholder="Ex: 300"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Equipamentos & Setup Geral (Opcional)
                        </label>
                        <textarea
                            rows={3}
                            value={aqDescription}
                            onChange={(e) => setAqDescription(e.target.value)}
                            placeholder="Ex: Skimmer Curve 7, luminária Hydra 32, substrato Samoa Pink, montado em Jan/2024..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium resize-none"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                        >
                            {submitting ? 'Salvando...' : 'Salvar Aquário'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
export default CustomerAquariumModal
