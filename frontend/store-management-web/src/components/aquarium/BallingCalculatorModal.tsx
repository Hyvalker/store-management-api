import {useState, useMemo, useEffect} from 'react'
import {
    FlaskConical,
    X,
    Copy,
    Check,
    Save,
    Droplets
} from 'lucide-react'
import {
    DEFAULT_REEF_TARGETS,
    getStoredBallingBrands,
    calculateBallingDosage,
    formatBallingWhatsAppPrescription,
    type BallingBrand
} from '../../services/ballingService'
import type {WaterParameterTest} from '../../types/aquarium'
import {useToast} from '../../contexts/ToastContext'
import {BallingPrescriptionTable} from './BallingPrescriptionTable'

interface BallingCalculatorModalProps {
    isOpen: boolean
    onClose: () => void
    customerName: string
    aquariumName: string
    aquariumVolumeLiters: number
    test: WaterParameterTest
    onSaveDiagnosis?: (notes: string) => Promise<void>
}

export function BallingCalculatorModal({
    isOpen,
    onClose,
    customerName,
    aquariumName,
    aquariumVolumeLiters,
    test,
    onSaveDiagnosis
}: BallingCalculatorModalProps) {
    const {toast} = useToast()

    // Load available brands / formulas (includes custom formulas configured in Settings)
    const [brands, setBrands] = useState<BallingBrand[]>(() => getStoredBallingBrands())

    // Reload stored brands whenever modal opens to reflect any updates made in Settings
    useEffect(() => {
        if (isOpen) {
            setBrands(getStoredBallingBrands())
        }
    }, [isOpen])

    const [selectedBrandId, setSelectedBrandId] = useState<string>('oceantech_ionic')
    const [volume, setVolume] = useState<number>(aquariumVolumeLiters > 0 ? aquariumVolumeLiters : 100)
    const [targetKh, setTargetKh] = useState<number>(DEFAULT_REEF_TARGETS.kh)
    const [targetCa, setTargetCa] = useState<number>(DEFAULT_REEF_TARGETS.calcium)
    const [targetMg, setTargetMg] = useState<number>(DEFAULT_REEF_TARGETS.magnesium)
    const [copied, setCopied] = useState<boolean>(false)
    const [saving, setSaving] = useState<boolean>(false)
    const [customIntro, setCustomIntro] = useState<string>(() => {
        return localStorage.getItem('bamba_balling_intro_tpl') || '🌊 *Calculadora de Balling Bamba Aqua: {MARCA}*'
    })
    const [showIntroEdit, setShowIntroEdit] = useState<boolean>(false)

    function handleUpdateIntro(val: string) {
        setCustomIntro(val)
        localStorage.setItem('bamba_balling_intro_tpl', val)
    }

    useEffect(() => {
        if (isOpen && aquariumVolumeLiters > 0) {
            setVolume(aquariumVolumeLiters)
        }
    }, [isOpen, aquariumVolumeLiters])

    // Calculation result with currently loaded brands
    const calculation = useMemo(() => {
        return calculateBallingDosage(
            selectedBrandId,
            volume,
            {
                kh: test.kh,
                calcium: test.calcium,
                magnesium: test.magnesium
            },
            {
                kh: targetKh,
                calcium: targetCa,
                magnesium: targetMg
            },
            brands
        )
    }, [selectedBrandId, volume, test.kh, test.calcium, test.magnesium, targetKh, targetCa, targetMg, brands])

    if (!isOpen) return null

    const formattedTestDate = test.testDate
        ? new Date(test.testDate).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric'
          })
        : ''

    async function handleCopyWhatsApp() {
        if (!calculation) return
        const text = formatBallingWhatsAppPrescription(
            customerName,
            aquariumName,
            formattedTestDate,
            calculation,
            customIntro
        )
        try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
            toast.success('Prescrição do Balling copiada com sucesso! Pronta para colar no WhatsApp.', 'Copiado!')
            setTimeout(() => setCopied(false), 3000)
        } catch {
            toast.error('Não foi possível copiar automaticamente para a área de transferência.', 'Erro ao Copiar')
        }
    }

    async function handleSaveToDiagnosis() {
        if (!calculation || !onSaveDiagnosis) return
        const text = formatBallingWhatsAppPrescription(
            customerName,
            aquariumName,
            formattedTestDate,
            calculation,
            customIntro
        )
        setSaving(true)
        try {
            await onSaveDiagnosis(text)
            toast.success('Prescrição de Balling salva no diagnóstico do teste!', 'Diagnóstico Atualizado')
            onClose()
        } catch {
            toast.error('Erro ao atualizar o diagnóstico do teste.', 'Falha ao Salvar')
        } finally {
            setSaving(false)
        }
    }

    const selectedBrand = brands.find((b) => b.id === selectedBrandId) || brands[0]

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl border border-sky-100">
                            <FlaskConical className="h-6 w-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md">
                                    Calculadora do Método Balling
                                </span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">
                                Dosagem Precisa para {aquariumName}
                            </h3>
                            <p className="text-xs text-slate-500">
                                Cliente: <span className="font-semibold text-slate-700">{customerName}</span> • Teste em{' '}
                                <span className="font-semibold text-slate-700">{formattedTestDate || 'Data recente'}</span>
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="space-y-5">
                    {/* Configuration Row: Brand & Volume */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                        {/* Brand Selector */}
                        <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Fabricante / Fórmula do Método Balling
                            </label>
                            <select
                                value={selectedBrandId}
                                onChange={(e) => setSelectedBrandId(e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                            >
                                {brands.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name} {b.id.startsWith('custom') ? '(Personalizada)' : ''}
                                    </option>
                                ))}
                            </select>
                            <p className="text-[11px] text-slate-500 mt-1">
                                {selectedBrand?.description}
                            </p>
                        </div>

                        {/* Aquarium Volume */}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Volume Real da Água (Litros)
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    min="1"
                                    value={volume}
                                    onChange={(e) => setVolume(Math.max(1, Number(e.target.value)))}
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                                    L
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Parameters Comparison Row */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                            <span>Parâmetros Medidos vs. Alvos Ideais:</span>
                            <span className="text-[11px] text-slate-400 font-normal">
                                Ajuste os alvos caso o cliente prefira outra faixa
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {/* KH */}
                            <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-xs font-bold text-indigo-900">Reserva (KH)</span>
                                    <span className="text-xs font-mono font-bold text-slate-600">
                                        Medido: {test.kh ?? '—'} dKH
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <label className="text-[11px] text-slate-500">Alvo:</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        min="5"
                                        max="14"
                                        value={targetKh}
                                        onChange={(e) => setTargetKh(Number(e.target.value))}
                                        className="w-full px-2 py-1 bg-white border border-indigo-200 rounded text-xs font-mono font-bold text-indigo-900"
                                    />
                                    <span className="text-[11px] text-slate-500">dKH</span>
                                </div>
                            </div>

                            {/* Cálcio */}
                            <div className="p-3 bg-teal-50/50 border border-teal-100 rounded-xl">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-xs font-bold text-teal-900">Cálcio (Ca)</span>
                                    <span className="text-xs font-mono font-bold text-slate-600">
                                        Medido: {test.calcium ?? '—'} ppm
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <label className="text-[11px] text-slate-500">Alvo:</label>
                                    <input
                                        type="number"
                                        step="5"
                                        min="300"
                                        max="550"
                                        value={targetCa}
                                        onChange={(e) => setTargetCa(Number(e.target.value))}
                                        className="w-full px-2 py-1 bg-white border border-teal-200 rounded text-xs font-mono font-bold text-teal-900"
                                    />
                                    <span className="text-[11px] text-slate-500">ppm</span>
                                </div>
                            </div>

                            {/* Magnésio */}
                            <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-xs font-bold text-purple-900">Magnésio (Mg)</span>
                                    <span className="text-xs font-mono font-bold text-slate-600">
                                        Medido: {test.magnesium ?? '—'} ppm
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <label className="text-[11px] text-slate-500">Alvo:</label>
                                    <input
                                        type="number"
                                        step="10"
                                        min="1000"
                                        max="1600"
                                        value={targetMg}
                                        onChange={(e) => setTargetMg(Number(e.target.value))}
                                        className="w-full px-2 py-1 bg-white border border-purple-200 rounded text-xs font-mono font-bold text-purple-900"
                                    />
                                    <span className="text-[11px] text-slate-500">ppm</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Header Customizer for Marcelo */}
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <span>Título / Cabeçalho do Laudo WhatsApp:</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowIntroEdit(!showIntroEdit)}
                                className="text-[11px] font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
                            >
                                {showIntroEdit ? 'Ocultar Edição' : 'Personalizar Texto'}
                            </button>
                        </div>
                        {showIntroEdit ? (
                            <div className="space-y-1">
                                <input
                                    type="text"
                                    value={customIntro}
                                    onChange={(e) => handleUpdateIntro(e.target.value)}
                                    placeholder="Ex: Calculadora de Balling Bamba Aqua: {MARCA}"
                                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-hidden"
                                />
                                <span className="text-[10px] text-slate-400 block">
                                    Dica: Use <code>{'{MARCA}'}</code>, <code>{'{CLIENTE}'}</code> ou <code>{'{AQUARIO}'}</code> para substituição automática.
                                </span>
                            </div>
                        ) : (
                            <p className="text-xs font-mono font-medium text-slate-600 bg-white/70 p-2 rounded-lg border border-slate-200 truncate">
                                {customIntro.replace('{MARCA}', selectedBrand.name).replace('{CLIENTE}', customerName)}
                            </p>
                        )}
                    </div>

                    {/* Clean Dosage Table Component */}
                    <BallingPrescriptionTable
                        calculation={calculation}
                        customTitle="Tabela Rápida de Aplicação"
                    />

                    {/* Results / Treatment Plan */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Detalhes & Orientações de Cada Componente
                        </h4>

                        {/* Monocomponent Result */}
                        {calculation?.monoPlan && (
                            <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full bg-sky-500" />
                                        <span className="text-xs font-bold text-sky-950">
                                            {calculation.monoPlan.componentName}
                                        </span>
                                    </div>
                                    <span className="text-[11px] text-sky-700 font-semibold bg-sky-100 px-2 py-0.5 rounded">
                                        {calculation.monoPlan.deltaKh > 0
                                            ? `Subir ${calculation.monoPlan.deltaKh} dKH`
                                            : `Subir ${calculation.monoPlan.deltaCa} ppm Ca`}
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1 text-xs">
                                    <div className="bg-white/80 p-2 rounded-lg border border-sky-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Diária:</span>
                                        <strong className="text-sky-900 font-mono text-sm">
                                            {calculation.monoPlan.dailyDoseMl} mL/dia
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-sky-100">
                                        <span className="text-[10px] text-slate-500 block">Duração Segura:</span>
                                        <strong className="text-sky-900 font-mono text-sm">
                                            {calculation.monoPlan.daysRecommended}{' '}
                                            {calculation.monoPlan.daysRecommended === 1 ? 'dia' : 'dias'}
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-sky-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Total de Correção:</span>
                                        <strong className="text-sky-900 font-mono text-sm">
                                            {calculation.monoPlan.totalDoseMl} mL
                                        </strong>
                                    </div>
                                </div>
                                <p className="text-[11px] text-slate-600">
                                    {calculation.monoPlan.instructions}
                                </p>
                            </div>
                        )}

                        {/* KH Result */}
                        {calculation?.khPlan && (
                            <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full bg-indigo-500" />
                                        <span className="text-xs font-bold text-indigo-950">
                                            {calculation.khPlan.componentName}
                                        </span>
                                    </div>
                                    <span className="text-[11px] text-indigo-700 font-semibold bg-indigo-100 px-2 py-0.5 rounded">
                                        Subir {calculation.khPlan.delta} dKH
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1 text-xs">
                                    <div className="bg-white/80 p-2 rounded-lg border border-indigo-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Diária:</span>
                                        <strong className="text-indigo-900 font-mono text-sm">
                                            {calculation.khPlan.dailyDoseMl} mL/dia
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-indigo-100">
                                        <span className="text-[10px] text-slate-500 block">Duração Segura:</span>
                                        <strong className="text-indigo-900 font-mono text-sm">
                                            {calculation.khPlan.daysRecommended}{' '}
                                            {calculation.khPlan.daysRecommended === 1 ? 'dia' : 'dias'}
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-indigo-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Total de Correção:</span>
                                        <strong className="text-indigo-900 font-mono text-sm">
                                            {calculation.khPlan.totalDoseMl} mL
                                        </strong>
                                    </div>
                                </div>
                                <p className="text-[11px] text-slate-600">
                                    {calculation.khPlan.instructions}
                                </p>
                            </div>
                        )}

                        {/* Calcium Result */}
                        {calculation?.calciumPlan && (
                            <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full bg-teal-500" />
                                        <span className="text-xs font-bold text-teal-950">
                                            {calculation.calciumPlan.componentName}
                                        </span>
                                    </div>
                                    <span className="text-[11px] text-teal-700 font-semibold bg-teal-100 px-2 py-0.5 rounded">
                                        Subir {calculation.calciumPlan.delta} ppm
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1 text-xs">
                                    <div className="bg-white/80 p-2 rounded-lg border border-teal-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Diária:</span>
                                        <strong className="text-teal-900 font-mono text-sm">
                                            {calculation.calciumPlan.dailyDoseMl} mL/dia
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-teal-100">
                                        <span className="text-[10px] text-slate-500 block">Duração Segura:</span>
                                        <strong className="text-teal-900 font-mono text-sm">
                                            {calculation.calciumPlan.daysRecommended}{' '}
                                            {calculation.calciumPlan.daysRecommended === 1 ? 'dia' : 'dias'}
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-teal-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Total de Correção:</span>
                                        <strong className="text-teal-900 font-mono text-sm">
                                            {calculation.calciumPlan.totalDoseMl} mL
                                        </strong>
                                    </div>
                                </div>
                                <p className="text-[11px] text-slate-600">
                                    {calculation.calciumPlan.instructions}
                                </p>
                            </div>
                        )}

                        {/* Magnesium Result */}
                        {calculation?.magnesiumPlan && (
                            <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full bg-purple-500" />
                                        <span className="text-xs font-bold text-purple-950">
                                            {calculation.magnesiumPlan.componentName}
                                        </span>
                                    </div>
                                    <span className="text-[11px] text-purple-700 font-semibold bg-purple-100 px-2 py-0.5 rounded">
                                        Subir {calculation.magnesiumPlan.delta} ppm
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1 text-xs">
                                    <div className="bg-white/80 p-2 rounded-lg border border-purple-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Diária:</span>
                                        <strong className="text-purple-900 font-mono text-sm">
                                            {calculation.magnesiumPlan.dailyDoseMl} mL/dia
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-purple-100">
                                        <span className="text-[10px] text-slate-500 block">Duração Segura:</span>
                                        <strong className="text-purple-900 font-mono text-sm">
                                            {calculation.magnesiumPlan.daysRecommended}{' '}
                                            {calculation.magnesiumPlan.daysRecommended === 1 ? 'dia' : 'dias'}
                                        </strong>
                                    </div>
                                    <div className="bg-white/80 p-2 rounded-lg border border-purple-100">
                                        <span className="text-[10px] text-slate-500 block">Dose Total de Correção:</span>
                                        <strong className="text-purple-900 font-mono text-sm">
                                            {calculation.magnesiumPlan.totalDoseMl} mL
                                        </strong>
                                    </div>
                                </div>
                                <p className="text-[11px] text-slate-600">
                                    {calculation.magnesiumPlan.instructions}
                                </p>
                            </div>
                        )}

                        {/* If All Parameters Are In Balance */}
                        {!calculation?.monoPlan && !calculation?.khPlan && !calculation?.calciumPlan && !calculation?.magnesiumPlan && (
                            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-1">
                                <p className="text-xs font-bold text-emerald-900">
                                    Água Perfeitamente Balanceada!
                                </p>
                                <p className="text-[11px] text-emerald-700">
                                    KH, Cálcio e Magnésio estão iguais ou acima dos níveis ideais desejados. Nenhuma correção é necessária no momento.
                                </p>
                            </div>
                        )}

                        {/* Maintenance Recommendation */}
                        <div className="p-3 bg-slate-100/80 rounded-xl flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 text-slate-700">
                                <Droplets className="h-4 w-4 text-sky-600 shrink-0" />
                                <span>
                                    <strong className="text-slate-900">Manutenção Diária Contínua Sugerida:</strong> Aprox.{' '}
                                    <span className="font-mono font-bold text-sky-700">{calculation?.maintenanceSuggestedDailyMl} mL/dia</span> para manter o recife estabilizado.
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-xs text-slate-500 hover:text-slate-700 font-semibold cursor-pointer"
                        >
                            Fechar
                        </button>

                        <div className="flex items-center gap-2.5 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={handleCopyWhatsApp}
                                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                <span>{copied ? 'Copiado para WhatsApp!' : 'Copiar para WhatsApp'}</span>
                            </button>

                            {onSaveDiagnosis && (
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleSaveToDiagnosis}
                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                                >
                                    <Save className="h-4 w-4" />
                                    <span>{saving ? 'Gravando...' : 'Salvar no Diagnóstico'}</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
