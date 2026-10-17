import {useState, useMemo, useEffect} from 'react'
import {
    FlaskConical,
    X,
    Copy,
    Check,
    Save,
    Droplets,
    Sliders,
    Sparkles,
    ShieldAlert,
    Settings,
    RotateCcw,
    PlusCircle,
    ArrowRight,
    Info,
    CheckCircle2
} from 'lucide-react'
import {
    DEFAULT_REEF_TARGETS,
    getStoredBallingBrands,
    saveBallingBrandConfig,
    resetBallingBrandConfig,
    calculateBallingDosage,
    formatBallingWhatsAppPrescription,
    type BallingBrand
} from '../../services/ballingService'
import type {WaterParameterTest} from '../../types/aquarium'
import {useToast} from '../../contexts/ToastContext'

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

    // Active tab: 'calculator' vs 'settings'
    const [activeTab, setActiveTab] = useState<'calculator' | 'settings'>('calculator')

    // Brands list loaded from local storage / defaults
    const [brands, setBrands] = useState<BallingBrand[]>(() => getStoredBallingBrands())

    // Calculator Form states
    const [selectedBrandId, setSelectedBrandId] = useState<string>('oceantech_ionic')
    const [volume, setVolume] = useState<number>(aquariumVolumeLiters > 0 ? aquariumVolumeLiters : 100)
    const [targetKh, setTargetKh] = useState<number>(DEFAULT_REEF_TARGETS.kh)
    const [targetCa, setTargetCa] = useState<number>(DEFAULT_REEF_TARGETS.calcium)
    const [targetMg, setTargetMg] = useState<number>(DEFAULT_REEF_TARGETS.magnesium)
    const [copied, setCopied] = useState<boolean>(false)
    const [saving, setSaving] = useState<boolean>(false)

    // Settings tab state (brand currently being edited)
    const [editingBrandId, setEditingBrandId] = useState<string>('custom_balling_manual')
    const [editName, setEditName] = useState<string>('')
    const [editDesc, setEditDesc] = useState<string>('')
    const [editMaint, setEditMaint] = useState<number>(5)

    // KH Component edit fields
    const [editKhName, setEditKhName] = useState<string>('')
    const [editKhFactor, setEditKhFactor] = useState<number>(10)
    const [editKhElevation, setEditKhElevation] = useState<number>(1.0) // 10mL em 100L eleva X dKH
    const [editKhInstructions, setEditKhInstructions] = useState<string>('')

    // Ca Component edit fields
    const [editCaName, setEditCaName] = useState<string>('')
    const [editCaFactor, setEditCaFactor] = useState<number>(70)
    const [editCaElevation, setEditCaElevation] = useState<number>(7.0) // 10mL em 100L eleva X ppm Ca
    const [editCaInstructions, setEditCaInstructions] = useState<string>('')

    // Mg Component edit fields
    const [editMgName, setEditMgName] = useState<string>('')
    const [editMgFactor, setEditMgFactor] = useState<number>(12)
    const [editMgElevation, setEditMgElevation] = useState<number>(1.2) // 10mL em 100L eleva X ppm Mg
    const [editMgInstructions, setEditMgInstructions] = useState<string>('')

    // Populate editing form when editingBrandId changes or modal opens
    useEffect(() => {
        const target = brands.find((b) => b.id === editingBrandId) || brands[0]
        if (target) {
            setEditName(target.name)
            setEditDesc(target.description)
            setEditMaint(target.maintenanceSuggestedMlPer100L)

            // KH
            if (target.components.kh) {
                setEditKhName(target.components.kh.name)
                setEditKhFactor(target.components.kh.formulaFactor)
                setEditKhElevation(Number((target.components.kh.formulaFactor / 10).toFixed(2)))
                setEditKhInstructions(target.components.kh.instructions)
            } else {
                setEditKhName('')
                setEditKhFactor(10)
                setEditKhElevation(1.0)
                setEditKhInstructions('')
            }

            // Ca
            if (target.components.calcium) {
                setEditCaName(target.components.calcium.name)
                setEditCaFactor(target.components.calcium.formulaFactor)
                setEditCaElevation(Number((target.components.calcium.formulaFactor / 10).toFixed(1)))
                setEditCaInstructions(target.components.calcium.instructions)
            } else {
                setEditCaName('')
                setEditCaFactor(70)
                setEditCaElevation(7.0)
                setEditCaInstructions('')
            }

            // Mg
            if (target.components.magnesium) {
                setEditMgName(target.components.magnesium.name)
                setEditMgFactor(target.components.magnesium.formulaFactor)
                setEditMgElevation(Number((target.components.magnesium.formulaFactor / 10).toFixed(1)))
                setEditMgInstructions(target.components.magnesium.instructions)
            } else {
                setEditMgName('')
                setEditMgFactor(12)
                setEditMgElevation(1.2)
                setEditMgInstructions('')
            }
        }
    }, [editingBrandId, brands])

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

    function handleKhElevationChange(val: number) {
        setEditKhElevation(val)
        const factor = Math.max(0.1, Number((val * 10).toFixed(2)))
        setEditKhFactor(factor)
    }

    function handleKhFactorChange(val: number) {
        const factor = Math.max(0.1, val)
        setEditKhFactor(factor)
        setEditKhElevation(Number((factor / 10).toFixed(2)))
    }

    function handleCaElevationChange(val: number) {
        setEditCaElevation(val)
        const factor = Math.max(0.1, Number((val * 10).toFixed(1)))
        setEditCaFactor(factor)
    }

    function handleCaFactorChange(val: number) {
        const factor = Math.max(0.1, val)
        setEditCaFactor(factor)
        setEditCaElevation(Number((factor / 10).toFixed(1)))
    }

    function handleMgElevationChange(val: number) {
        setEditMgElevation(val)
        const factor = Math.max(0.1, Number((val * 10).toFixed(1)))
        setEditMgFactor(factor)
    }

    function handleMgFactorChange(val: number) {
        const factor = Math.max(0.1, val)
        setEditMgFactor(factor)
        setEditMgElevation(Number((factor / 10).toFixed(1)))
    }

    function handleSaveCurrentBrandConfig() {
        const existing = brands.find((b) => b.id === editingBrandId)
        if (!existing) return

        const updated: BallingBrand = {
            ...existing,
            name: editName.trim() || existing.name,
            description: editDesc.trim() || existing.description,
            maintenanceSuggestedMlPer100L: Math.max(0.1, Number(editMaint) || 5),
            components: {
                ...existing.components,
                kh: existing.components.kh
                    ? {
                          name: editKhName.trim() || existing.components.kh.name,
                          formulaFactor: Math.max(0.1, editKhFactor),
                          instructions: editKhInstructions.trim() || existing.components.kh.instructions
                      }
                    : undefined,
                calcium: existing.components.calcium
                    ? {
                          name: editCaName.trim() || existing.components.calcium.name,
                          formulaFactor: Math.max(0.1, editCaFactor),
                          instructions: editCaInstructions.trim() || existing.components.calcium.instructions
                      }
                    : undefined,
                magnesium: existing.components.magnesium
                    ? {
                          name: editMgName.trim() || existing.components.magnesium.name,
                          formulaFactor: Math.max(0.1, editMgFactor),
                          instructions: editMgInstructions.trim() || existing.components.magnesium.instructions
                      }
                    : undefined
            }
        }

        const newBrandsList = saveBallingBrandConfig(updated)
        setBrands(newBrandsList)
        toast.success(`Fórmula "${updated.name}" atualizada e salva com sucesso!`, 'Personalização Salva')
    }

    function handleResetBrandDefaults() {
        if (!window.confirm('Deseja restaurar as fórmulas de dosagem originais desta marca?')) return
        const newBrandsList = resetBallingBrandConfig(editingBrandId)
        setBrands(newBrandsList)
        toast.info('Valores originais de fábrica restaurados.', 'Padrão Restaurado')
    }

    function handleCreateNewRecipe() {
        const newId = `custom_recipe_${Date.now()}`
        const newBrand: BallingBrand = {
            id: newId,
            name: `Fórmula Própria ${brands.filter((b) => b.id.startsWith('custom')).length + 1}`,
            description: 'Receita customizada pelo aquarista (sais puros ou diluição manual).',
            maintenanceSuggestedMlPer100L: 5,
            components: {
                kh: {
                    name: 'Solução KH Customizada',
                    formulaFactor: 10.0,
                    instructions: 'Dosar no sump com boa circulação.'
                },
                calcium: {
                    name: 'Solução Cálcio Customizada',
                    formulaFactor: 70.0,
                    instructions: 'Separar em pelo menos 30 min da dose de KH.'
                },
                magnesium: {
                    name: 'Solução Magnésio Customizada',
                    formulaFactor: 12.0,
                    instructions: 'Dosar junto ou antes do cálcio.'
                }
            }
        }

        const newBrandsList = saveBallingBrandConfig(newBrand)
        setBrands(newBrandsList)
        setEditingBrandId(newId)
        toast.success(`Nova fórmula "${newBrand.name}" criada! Ajuste os valores abaixo.`, 'Nova Fórmula')
    }

    async function handleCopyWhatsApp() {
        if (!calculation) return
        const text = formatBallingWhatsAppPrescription(
            customerName,
            aquariumName,
            formattedTestDate,
            calculation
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
            calculation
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
                                    Calculadora Balling & Personalização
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

                {/* Tab Navigation Switcher */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl">
                    <button
                        type="button"
                        onClick={() => setActiveTab('calculator')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'calculator'
                                ? 'bg-white text-sky-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <FlaskConical className="h-4 w-4" />
                        <span>Calculadora & Prescrição</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingBrandId(selectedBrandId)
                            setActiveTab('settings')
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'settings'
                                ? 'bg-white text-sky-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <Settings className="h-4 w-4" />
                        <span>Personalização & Ajustes Manuais</span>
                    </button>
                </div>

                {/* TAB 1: CALCULADORA & PRESCRIÇÃO */}
                {activeTab === 'calculator' && (
                    <div className="space-y-5">
                        {/* Configuration Row: Brand & Volume & Targets */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                            {/* Brand Selector */}
                            <div className="md:col-span-2">
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-bold text-slate-700">
                                        Fabricante / Fórmula do Método Balling
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingBrandId(selectedBrandId)
                                            setActiveTab('settings')
                                        }}
                                        className="text-[11px] font-semibold text-sky-600 hover:text-sky-800 flex items-center gap-1 cursor-pointer"
                                    >
                                        <span>Personalizar fórmula</span>
                                        <ArrowRight className="h-3 w-3" />
                                    </button>
                                </div>
                                <select
                                    value={selectedBrandId}
                                    onChange={(e) => setSelectedBrandId(e.target.value)}
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                                >
                                    {brands.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.name}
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
                                <span className="flex items-center gap-1.5">
                                    <Sliders className="h-4 w-4 text-sky-600" />
                                    <span>Parâmetros de Triangulação (Medido vs Meta Alvo)</span>
                                </span>
                                <span className="text-[11px] font-normal text-slate-500">
                                    Metas pré-configuradas para aquários de corais mistos
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {/* KH Box */}
                                <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-black text-slate-800">KH (Alcalinidade)</span>
                                        <span className="text-[10px] font-bold text-slate-400">dKH</span>
                                    </div>
                                    <div className="flex items-baseline justify-between text-xs">
                                        <span className="text-slate-500">Medido:</span>
                                        <span className="font-mono font-black text-slate-900 text-sm">
                                            {test.kh !== undefined && test.kh !== null ? `${test.kh} dKH` : 'Não aferido'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                        <label className="text-slate-500 text-[11px]">Meta:</label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            value={targetKh}
                                            onChange={(e) => setTargetKh(Number(e.target.value))}
                                            className="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-right font-mono font-bold text-xs"
                                        />
                                    </div>
                                </div>

                                {/* Calcium Box */}
                                <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-black text-slate-800">Cálcio (Ca)</span>
                                        <span className="text-[10px] font-bold text-slate-400">ppm</span>
                                    </div>
                                    <div className="flex items-baseline justify-between text-xs">
                                        <span className="text-slate-500">Medido:</span>
                                        <span className="font-mono font-black text-slate-900 text-sm">
                                            {test.calcium !== undefined && test.calcium !== null ? `${test.calcium} ppm` : 'Não aferido'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                        <label className="text-slate-500 text-[11px]">Meta:</label>
                                        <input
                                            type="number"
                                            step="5"
                                            value={targetCa}
                                            onChange={(e) => setTargetCa(Number(e.target.value))}
                                            className="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-right font-mono font-bold text-xs"
                                        />
                                    </div>
                                </div>

                                {/* Magnesium Box */}
                                <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-black text-slate-800">Magnésio (Mg)</span>
                                        <span className="text-[10px] font-bold text-slate-400">ppm</span>
                                    </div>
                                    <div className="flex items-baseline justify-between text-xs">
                                        <span className="text-slate-500">Medido:</span>
                                        <span className="font-mono font-black text-slate-900 text-sm">
                                            {test.magnesium !== undefined && test.magnesium !== null ? `${test.magnesium} ppm` : 'Não aferido'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                        <label className="text-slate-500 text-[11px]">Meta:</label>
                                        <input
                                            type="number"
                                            step="10"
                                            value={targetMg}
                                            onChange={(e) => setTargetMg(Number(e.target.value))}
                                            className="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-right font-mono font-bold text-xs"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Coral Safety Alert */}
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
                            <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                                <span className="font-bold">Protocolo de Segurança para Corais Sensíveis:</span>
                                <p className="text-[11px] text-amber-800">
                                    As doses corretivas foram automaticamente fracionadas para respeitar o limite máximo de elevação segura: máx. +1.4 dKH/dia, +20 ppm Ca/dia e +35 ppm Mg/dia.
                                </p>
                            </div>
                        </div>

                        {/* Calculation Plan Cards */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                <Sparkles className="h-4 w-4 text-sky-500" />
                                <span>Prescrição Calculada para o Cliente</span>
                            </h4>

                            {calculation?.monoPlan && (
                                <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-xs text-sky-950">
                                            {calculation.monoPlan.componentName}
                                        </span>
                                        <span className="text-xs font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full">
                                            Monocomponente
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                        <div className="bg-white p-2 rounded-lg border border-sky-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                            <span className="font-mono font-black text-sky-900 text-sm">
                                                {calculation.monoPlan.totalDoseMl} mL
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-sky-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Diária Recomendada</span>
                                            <span className="font-mono font-black text-emerald-700 text-sm">
                                                {calculation.monoPlan.dailyDoseMl} mL / dia
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-sky-100">
                                            <span className="text-[10px] text-slate-500 block">Período de Correção</span>
                                            <span className="font-mono font-black text-slate-800 text-sm">
                                                {calculation.monoPlan.daysRecommended} dia(s)
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-slate-600 italic">
                                        {calculation.monoPlan.instructions}
                                    </p>
                                </div>
                            )}

                            {calculation?.khPlan && (
                                <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-xs text-indigo-950">
                                            1️⃣ {calculation.khPlan.componentName} (Reserva Alcalina)
                                        </span>
                                        <span className="text-xs font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full">
                                            Déficit: +{calculation.khPlan.delta.toFixed(1)} dKH
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                        <div className="bg-white p-2 rounded-lg border border-indigo-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                            <span className="font-mono font-black text-indigo-900 text-sm">
                                                {calculation.khPlan.totalDoseMl} mL
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-indigo-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Diária Segura</span>
                                            <span className="font-mono font-black text-emerald-700 text-sm">
                                                {calculation.khPlan.dailyDoseMl} mL / dia
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-indigo-100">
                                            <span className="text-[10px] text-slate-500 block">Duração do Tratamento</span>
                                            <span className="font-mono font-black text-slate-800 text-sm">
                                                {calculation.khPlan.daysRecommended} dia(s)
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-slate-600">
                                        {calculation.khPlan.instructions}
                                    </p>
                                </div>
                            )}

                            {calculation?.calciumPlan && (
                                <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-xs text-teal-950">
                                            2️⃣ {calculation.calciumPlan.componentName} (Cálcio)
                                        </span>
                                        <span className="text-xs font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                                            Déficit: +{Math.round(calculation.calciumPlan.delta)} ppm
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                        <div className="bg-white p-2 rounded-lg border border-teal-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                            <span className="font-mono font-black text-teal-900 text-sm">
                                                {calculation.calciumPlan.totalDoseMl} mL
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-teal-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Diária Segura</span>
                                            <span className="font-mono font-black text-emerald-700 text-sm">
                                                {calculation.calciumPlan.dailyDoseMl} mL / dia
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-teal-100">
                                            <span className="text-[10px] text-slate-500 block">Duração do Tratamento</span>
                                            <span className="font-mono font-black text-slate-800 text-sm">
                                                {calculation.calciumPlan.daysRecommended} dia(s)
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-slate-600">
                                        {calculation.calciumPlan.instructions}
                                    </p>
                                </div>
                            )}

                            {calculation?.magnesiumPlan && (
                                <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-xs text-purple-950">
                                            3️⃣ {calculation.magnesiumPlan.componentName} (Magnésio)
                                        </span>
                                        <span className="text-xs font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                                            Déficit: +{Math.round(calculation.magnesiumPlan.delta)} ppm
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                        <div className="bg-white p-2 rounded-lg border border-purple-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                            <span className="font-mono font-black text-purple-900 text-sm">
                                                {calculation.magnesiumPlan.totalDoseMl} mL
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-purple-100">
                                            <span className="text-[10px] text-slate-500 block">Dose Diária Segura</span>
                                            <span className="font-mono font-black text-emerald-700 text-sm">
                                                {calculation.magnesiumPlan.dailyDoseMl} mL / dia
                                            </span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-purple-100">
                                            <span className="text-[10px] text-slate-500 block">Duração do Tratamento</span>
                                            <span className="font-mono font-black text-slate-800 text-sm">
                                                {calculation.magnesiumPlan.daysRecommended} dia(s)
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-slate-600">
                                        {calculation.magnesiumPlan.instructions}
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

                        {/* Footer Buttons for Tab 1 */}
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
                )}

                {/* TAB 2: CONFIGURAÇÕES & AJUSTES MANUAIS */}
                {activeTab === 'settings' && (
                    <div className="space-y-5">
                        {/* Formula Selector & Add New Recipe */}
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <label className="block text-xs font-bold text-slate-800">
                                    Selecione o Fabricante ou Fórmula para Ajustar:
                                </label>
                                <button
                                    type="button"
                                    onClick={handleCreateNewRecipe}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
                                >
                                    <PlusCircle className="h-3.5 w-3.5" />
                                    <span>Criar Nova Fórmula Manual</span>
                                </button>
                            </div>

                            <select
                                value={editingBrandId}
                                onChange={(e) => setEditingBrandId(e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                            >
                                {brands.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name}
                                    </option>
                                ))}
                            </select>

                            <div className="flex items-center gap-2 text-xs text-slate-500 bg-white p-2.5 rounded-lg border border-slate-200">
                                <Info className="h-4 w-4 text-sky-500 shrink-0" />
                                <span>
                                    Você pode alterar os nomes dos produtos, as doses de referência e a concentração. As alterações ficam gravadas automaticamente.
                                </span>
                            </div>
                        </div>

                        {/* Editable Brand Details */}
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Nome de Exibição da Fórmula / Marca
                                    </label>
                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Dose Diária Manutenção (mL/100L)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.5"
                                        min="0.1"
                                        value={editMaint}
                                        onChange={(e) => setEditMaint(Math.max(0.1, Number(e.target.value)))}
                                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold font-mono text-slate-900 focus:border-sky-500 focus:outline-hidden"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Descrição & Notas de Preparo / Diluição
                                </label>
                                <textarea
                                    rows={2}
                                    value={editDesc}
                                    onChange={(e) => setEditDesc(e.target.value)}
                                    placeholder="Ex: Diluir 100g de bicarbonato em 1L de água deionizada..."
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-sky-500 focus:outline-hidden"
                                />
                            </div>

                            {/* Section: Componente KH */}
                            <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-xl space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                                        1️⃣ Componente KH (Reserva Alcalina)
                                    </span>
                                    <span className="text-[11px] font-mono text-indigo-700 font-bold bg-indigo-100 px-2 py-0.5 rounded">
                                        Fator de Cálculo: {editKhFactor}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Nome do Produto / Solução
                                        </label>
                                        <input
                                            type="text"
                                            value={editKhName}
                                            onChange={(e) => setEditKhName(e.target.value)}
                                            placeholder="Ex: Solução KH Bicarbonato P.A."
                                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-hidden"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Dose Referência (10 mL / 100L)
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                step="0.05"
                                                min="0.01"
                                                value={editKhElevation}
                                                onChange={(e) => handleKhElevationChange(Number(e.target.value))}
                                                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-indigo-900 focus:border-indigo-500 focus:outline-hidden"
                                            />
                                            <span className="text-xs font-bold text-slate-500 shrink-0">dKH</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Fator Direto da Fórmula
                                        </label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            min="0.1"
                                            value={editKhFactor}
                                            onChange={(e) => handleKhFactorChange(Number(e.target.value))}
                                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-indigo-900 focus:border-indigo-500 focus:outline-hidden"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                        Instruções de Dosagem para o Cliente
                                    </label>
                                    <input
                                        type="text"
                                        value={editKhInstructions}
                                        onChange={(e) => setEditKhInstructions(e.target.value)}
                                        placeholder="Ex: Dosar no sump pela manhã em local de alto fluxo."
                                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-indigo-500 focus:outline-hidden"
                                    />
                                </div>
                            </div>

                            {/* Section: Componente Cálcio */}
                            <div className="p-4 bg-teal-50/50 border border-teal-200 rounded-xl space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-teal-950 uppercase tracking-wider">
                                        2️⃣ Componente Cálcio (Ca)
                                    </span>
                                    <span className="text-[11px] font-mono text-teal-700 font-bold bg-teal-100 px-2 py-0.5 rounded">
                                        Fator de Cálculo: {editCaFactor}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Nome do Produto / Solução
                                        </label>
                                        <input
                                            type="text"
                                            value={editCaName}
                                            onChange={(e) => setEditCaName(e.target.value)}
                                            placeholder="Ex: Solução Cálcio Cloreto P.A."
                                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-teal-500 focus:outline-hidden"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Dose Referência (10 mL / 100L)
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                step="0.5"
                                                min="0.1"
                                                value={editCaElevation}
                                                onChange={(e) => handleCaElevationChange(Number(e.target.value))}
                                                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-teal-900 focus:border-teal-500 focus:outline-hidden"
                                            />
                                            <span className="text-xs font-bold text-slate-500 shrink-0">ppm Ca</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Fator Direto da Fórmula
                                        </label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0.1"
                                            value={editCaFactor}
                                            onChange={(e) => handleCaFactorChange(Number(e.target.value))}
                                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-teal-900 focus:border-teal-500 focus:outline-hidden"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                        Instruções de Dosagem para o Cliente
                                    </label>
                                    <input
                                        type="text"
                                        value={editCaInstructions}
                                        onChange={(e) => setEditCaInstructions(e.target.value)}
                                        placeholder="Ex: Dosar com intervalo de pelo menos 30 a 60 minutos do componente KH."
                                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-teal-500 focus:outline-hidden"
                                    />
                                </div>
                            </div>

                            {/* Section: Componente Magnésio */}
                            <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-xl space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                                        3️⃣ Componente Magnésio (Mg)
                                    </span>
                                    <span className="text-[11px] font-mono text-purple-700 font-bold bg-purple-100 px-2 py-0.5 rounded">
                                        Fator de Cálculo: {editMgFactor}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Nome do Produto / Solução
                                        </label>
                                        <input
                                            type="text"
                                            value={editMgName}
                                            onChange={(e) => setEditMgName(e.target.value)}
                                            placeholder="Ex: Solução Magnésio Cloreto/Sulfato P.A."
                                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-purple-500 focus:outline-hidden"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Dose Referência (10 mL / 100L)
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                step="0.1"
                                                min="0.1"
                                                value={editMgElevation}
                                                onChange={(e) => handleMgElevationChange(Number(e.target.value))}
                                                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-purple-900 focus:border-purple-500 focus:outline-hidden"
                                            />
                                            <span className="text-xs font-bold text-slate-500 shrink-0">ppm Mg</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Fator Direto da Fórmula
                                        </label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0.1"
                                            value={editMgFactor}
                                            onChange={(e) => handleMgFactorChange(Number(e.target.value))}
                                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-purple-900 focus:border-purple-500 focus:outline-hidden"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                        Instruções de Dosagem para o Cliente
                                    </label>
                                    <input
                                        type="text"
                                        value={editMgInstructions}
                                        onChange={(e) => setEditMgInstructions(e.target.value)}
                                        placeholder="Ex: Corrija o magnésio junto ou antes do cálcio para estabilizar."
                                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-purple-500 focus:outline-hidden"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Footer Buttons for Tab 2 */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={handleResetBrandDefaults}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-rose-600 hover:text-rose-700 font-semibold hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Restaurar Padrão desta Marca</span>
                            </button>

                            <div className="flex items-center gap-2.5 w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={handleSaveCurrentBrandConfig}
                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                                >
                                    <Save className="h-4 w-4" />
                                    <span>Salvar Ajustes desta Fórmula</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        handleSaveCurrentBrandConfig()
                                        setSelectedBrandId(editingBrandId)
                                        setActiveTab('calculator')
                                    }}
                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                                >
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>Usar na Calculadora</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
