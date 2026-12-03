import {Activity, MessageSquare, Droplets, Stethoscope} from 'lucide-react'
import type {Aquarium, WaterParameterTest} from '../../../types/aquarium'
import {
    evaluateParameter,
    getWaterParameterRules,
    type WaterParameterKey
} from '../../../services/waterParameterRulesService'

interface CustomerWaterTestModalProps {
    isOpen: boolean
    editingTest: WaterParameterTest | null
    selectedAquarium: Aquarium | null
    operatorName?: string
    testDate: string
    setTestDate: (date: string) => void
    testClientReport: string
    setTestClientReport: (report: string) => void
    testDiagnosisNotes: string
    setTestDiagnosisNotes: (notes: string) => void
    testPh: string
    setTestPh: (v: string) => void
    testSalinity: string
    setTestSalinity: (v: string) => void
    testTemperature: string
    setTestTemperature: (v: string) => void
    testAmmonia: string
    setTestAmmonia: (v: string) => void
    testNitrite: string
    setTestNitrite: (v: string) => void
    testNitrate: string
    setTestNitrate: (v: string) => void
    testPhosphate: string
    setTestPhosphate: (v: string) => void
    testKh: string
    setTestKh: (v: string) => void
    testGh: string
    setTestGh: (v: string) => void
    testCalcium: string
    setTestCalcium: (v: string) => void
    testMagnesium: string
    setTestMagnesium: (v: string) => void
    testSilicate: string
    setTestSilicate: (v: string) => void
    submitting: boolean
    onClose: () => void
    onSubmit: (e: React.FormEvent) => void
}

export function CustomerWaterTestModal({
    isOpen,
    editingTest,
    selectedAquarium,
    operatorName,
    testDate,
    setTestDate,
    testClientReport,
    setTestClientReport,
    testDiagnosisNotes,
    setTestDiagnosisNotes,
    testPh,
    setTestPh,
    testSalinity,
    setTestSalinity,
    testTemperature,
    setTestTemperature,
    testAmmonia,
    setTestAmmonia,
    testNitrite,
    setTestNitrite,
    testNitrate,
    setTestNitrate,
    testPhosphate,
    setTestPhosphate,
    testKh,
    setTestKh,
    testGh,
    setTestGh,
    testCalcium,
    setTestCalcium,
    testMagnesium,
    setTestMagnesium,
    testSilicate,
    setTestSilicate,
    submitting,
    onClose,
    onSubmit,
}: CustomerWaterTestModalProps) {
    if (!isOpen || !selectedAquarium) return null

    function renderInputFeedback(paramKey: WaterParameterKey, valueStr: string) {
        if (!selectedAquarium) return null
        const rules = selectedAquarium.type === 'MARINE' ? getWaterParameterRules().MARINE : getWaterParameterRules().FRESHWATER
        const rule = rules[paramKey]
        if (!rule || !rule.enabled) return null

        if (!valueStr || isNaN(Number(valueStr))) {
            const unitSuffix = rule.unit ? ` ${rule.unit}` : ''
            return (
                <span className="block text-[9px] text-slate-400 mt-0.5 truncate font-medium">
                    {rule.isUpperOnly ? `Meta: ≤ ${rule.idealMax}${unitSuffix}` : `Ideal: ${rule.idealMin} a ${rule.idealMax}${unitSuffix}`}
                </span>
            )
        }

        const res = evaluateParameter(selectedAquarium.type, paramKey, Number(valueStr))
        if (!res || res.status === 'DISABLED') return null

        const color =
            res.status === 'IDEAL'
                ? 'text-emerald-600 font-bold'
                : res.status === 'WARNING_LOW'
                ? 'text-amber-600 font-bold'
                : res.status === 'WARNING_HIGH'
                ? 'text-orange-600 font-bold'
                : 'text-rose-600 font-extrabold animate-pulse'

        return (
            <span className={`block text-[9px] mt-0.5 truncate ${color}`}>
                {res.tag}
            </span>
        )
    }

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                            <Activity className="h-4 w-4 text-emerald-600" />
                            <span>
                                {editingTest ? 'Editar Medição de Água' : 'Nova Medição de Parâmetros'}
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-500">
                            Aquário: {selectedAquarium.name} ({selectedAquarium.type === 'MARINE' ? 'Marinho' : 'Água Doce'})
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                    >
                        Fechar
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4 text-xs">
                    {/* Date input */}
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Data e Hora da Medição
                        </label>
                        <input
                            type="datetime-local"
                            required
                            value={testDate}
                            onChange={(e) => setTestDate(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-mono font-medium"
                        />
                    </div>

                    {/* Client Report */}
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                            <MessageSquare className="h-3.5 w-3.5 text-amber-600" />
                            <span>Relato do Cliente / Motivo da Consulta (Opcional)</span>
                        </label>
                        <textarea
                            rows={2}
                            value={testClientReport}
                            onChange={(e) => setTestClientReport(e.target.value)}
                            placeholder="Ex: Cliente notou água esbranquiçada e peixes respirando na superfície após colocar nova rocha..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 focus:outline-hidden font-medium resize-none"
                        />
                    </div>

                    {/* Parameters Grid */}
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                                <span>Níveis dos Parâmetros Medidos</span>
                            </span>
                            <span className="text-[10px] text-slate-400">
                                Preencha apenas o que mediu hoje (campos opcionais)
                            </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                            {/* pH */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    pH
                                </label>
                                <input
                                    type="number"
                                    step="0.05"
                                    placeholder="Ex: 8.2"
                                    value={testPh}
                                    onChange={(e) => setTestPh(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('ph', testPh)}
                            </div>

                            {/* Salinidade */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Salinidade / Densidade
                                </label>
                                <input
                                    type="number"
                                    step="0.001"
                                    placeholder="Ex: 1.025 ou 35"
                                    value={testSalinity}
                                    onChange={(e) => setTestSalinity(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('salinity', testSalinity)}
                            </div>

                            {/* Temperatura */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Temperatura (°C)
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    placeholder="Ex: 25.5"
                                    value={testTemperature}
                                    onChange={(e) => setTestTemperature(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('temperature', testTemperature)}
                            </div>

                            {/* Amônia */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Amônia NH₃ (ppm)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="Ex: 0.0"
                                    value={testAmmonia}
                                    onChange={(e) => setTestAmmonia(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('ammonia', testAmmonia)}
                            </div>

                            {/* Nitrito */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Nitrito NO₂ (ppm)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="Ex: 0.0"
                                    value={testNitrite}
                                    onChange={(e) => setTestNitrite(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('nitrite', testNitrite)}
                            </div>

                            {/* Nitrato */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Nitrato NO₃ (ppm)
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    placeholder="Ex: 5.0"
                                    value={testNitrate}
                                    onChange={(e) => setTestNitrate(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('nitrate', testNitrate)}
                            </div>

                            {/* Fosfato */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Fosfato PO₄ (ppm)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="Ex: 0.03"
                                    value={testPhosphate}
                                    onChange={(e) => setTestPhosphate(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('phosphate', testPhosphate)}
                            </div>

                            {/* KH */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Reserva Alcalina KH (dKH)
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    placeholder="Ex: 8.5"
                                    value={testKh}
                                    onChange={(e) => setTestKh(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('kh', testKh)}
                            </div>

                            {/* GH */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Dureza Geral GH (dGH)
                                </label>
                                <input
                                    type="number"
                                    step="0.5"
                                    placeholder="Ex: 6.0"
                                    value={testGh}
                                    onChange={(e) => setTestGh(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('gh', testGh)}
                            </div>

                            {/* Cálcio */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Cálcio Ca (ppm)
                                </label>
                                <input
                                    type="number"
                                    step="5"
                                    placeholder="Ex: 430"
                                    value={testCalcium}
                                    onChange={(e) => setTestCalcium(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('calcium', testCalcium)}
                            </div>

                            {/* Magnésio */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Magnésio Mg (ppm)
                                </label>
                                <input
                                    type="number"
                                    step="10"
                                    placeholder="Ex: 1350"
                                    value={testMagnesium}
                                    onChange={(e) => setTestMagnesium(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('magnesium', testMagnesium)}
                            </div>

                            {/* Silicato */}
                            <div>
                                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                                    Silicato SiO₂ (ppm)
                                </label>
                                <input
                                    type="number"
                                    step="0.05"
                                    placeholder="Ex: 0.1"
                                    value={testSilicate}
                                    onChange={(e) => setTestSilicate(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {renderInputFeedback('silicate', testSilicate)}
                            </div>
                        </div>
                    </div>

                    {/* Diagnosis & Recommendations */}
                    <div className="pt-2 border-t border-slate-100">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                            <Stethoscope className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Diagnóstico & Recomendações ({operatorName || 'Equipe Bamba Aqua'}) (Opcional)</span>
                        </label>
                        <textarea
                            rows={3}
                            value={testDiagnosisNotes}
                            onChange={(e) => setTestDiagnosisNotes(e.target.value)}
                            placeholder="Ex: Nitrato elevado (20 ppm). Recomendada troca parcial de 20%, sifonagem do substrato e dosagem de bactérias. Retornar em 7 dias para novo teste."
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
                            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                        >
                            {submitting ? 'Salvando...' : 'Salvar Medição'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
export default CustomerWaterTestModal
