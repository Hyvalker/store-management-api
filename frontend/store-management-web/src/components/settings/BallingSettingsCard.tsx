import {useState, useEffect} from 'react'
import {
    FlaskConical,
    RotateCcw,
    Save,
    Plus,
    Trash2,
    CheckCircle2,
    Info,
    Sparkles
} from 'lucide-react'
import {
    getStoredBallingBrands,
    fetchBallingBrands,
    saveBallingBrandConfig,
    resetBallingBrandConfig,
    resetAllBallingBrands,
    deleteCustomBallingBrand,
    DEFAULT_BALLING_BRANDS,
    type BallingBrand
} from '../../services/ballingService'
import {useToast} from '../../contexts/ToastContext'

export function BallingSettingsCard() {
    const {toast} = useToast()
    const [brands, setBrands] = useState<BallingBrand[]>(getStoredBallingBrands())
    const [selectedBrandId, setSelectedBrandId] = useState<string>(brands[0]?.id || 'oceantech_ionic')
    const [savedSuccess, setSavedSuccess] = useState(false)

    // Form fields for currently selected brand
    const [editName, setEditName] = useState<string>('')
    const [editDesc, setEditDesc] = useState<string>('')
    const [editMaint, setEditMaint] = useState<number>(5)

    // KH Component
    const [editKhName, setEditKhName] = useState<string>('')
    const [editKhFactor, setEditKhFactor] = useState<number>(10)
    const [editKhElevation, setEditKhElevation] = useState<number>(1.0)
    const [editKhInstructions, setEditKhInstructions] = useState<string>('')

    // Ca Component
    const [editCaName, setEditCaName] = useState<string>('')
    const [editCaFactor, setEditCaFactor] = useState<number>(70)
    const [editCaElevation, setEditCaElevation] = useState<number>(7.0)
    const [editCaInstructions, setEditCaInstructions] = useState<string>('')

    // Mg Component
    const [editMgName, setEditMgName] = useState<string>('')
    const [editMgFactor, setEditMgFactor] = useState<number>(12)
    const [editMgElevation, setEditMgElevation] = useState<number>(1.2)
    const [editMgInstructions, setEditMgInstructions] = useState<string>('')

    // Monocomponent
    const [editMonoName, setEditMonoName] = useState<string>('')
    const [editMonoFactorKh, setEditMonoFactorKh] = useState<number>(8)
    const [editMonoFactorCa, setEditMonoFactorCa] = useState<number>(56)
    const [editMonoInstructions, setEditMonoInstructions] = useState<string>('')

    useEffect(() => {
        fetchBallingBrands().then((loaded) => {
            if (loaded.length > 0) {
                setBrands(loaded)
            }
        })
    }, [])

    const currentBrand = brands.find((b) => b.id === selectedBrandId) || brands[0]

    useEffect(() => {
        if (!currentBrand) return
        setEditName(currentBrand.name)
        setEditDesc(currentBrand.description)
        setEditMaint(currentBrand.maintenanceSuggestedMlPer100L)

        // Mono
        if (currentBrand.isMonocomponent && currentBrand.components.mono) {
            setEditMonoName(currentBrand.components.mono.name)
            setEditMonoFactorKh(currentBrand.components.mono.formulaFactorKh)
            setEditMonoFactorCa(currentBrand.components.mono.formulaFactorCa)
            setEditMonoInstructions(currentBrand.components.mono.instructions)
        } else {
            setEditMonoName('')
            setEditMonoFactorKh(8)
            setEditMonoFactorCa(56)
            setEditMonoInstructions('')
        }

        // KH
        if (currentBrand.components.kh) {
            setEditKhName(currentBrand.components.kh.name)
            setEditKhFactor(currentBrand.components.kh.formulaFactor)
            setEditKhElevation(Number((currentBrand.components.kh.formulaFactor / 10).toFixed(2)))
            setEditKhInstructions(currentBrand.components.kh.instructions)
        } else {
            setEditKhName('')
            setEditKhFactor(10)
            setEditKhElevation(1.0)
            setEditKhInstructions('')
        }

        // Ca
        if (currentBrand.components.calcium) {
            setEditCaName(currentBrand.components.calcium.name)
            setEditCaFactor(currentBrand.components.calcium.formulaFactor)
            setEditCaElevation(Number((currentBrand.components.calcium.formulaFactor / 10).toFixed(1)))
            setEditCaInstructions(currentBrand.components.calcium.instructions)
        } else {
            setEditCaName('')
            setEditCaFactor(70)
            setEditCaElevation(7.0)
            setEditCaInstructions('')
        }

        // Mg
        if (currentBrand.components.magnesium) {
            setEditMgName(currentBrand.components.magnesium.name)
            setEditMgFactor(currentBrand.components.magnesium.formulaFactor)
            setEditMgElevation(Number((currentBrand.components.magnesium.formulaFactor / 10).toFixed(1)))
            setEditMgInstructions(currentBrand.components.magnesium.instructions)
        } else {
            setEditMgName('')
            setEditMgFactor(12)
            setEditMgElevation(1.2)
            setEditMgInstructions('')
        }
    }, [currentBrand])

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

    function handleSaveCurrentBrand() {
        if (!currentBrand) return

        const updated: BallingBrand = {
            ...currentBrand,
            name: editName.trim() || currentBrand.name,
            description: editDesc.trim() || currentBrand.description,
            maintenanceSuggestedMlPer100L: Math.max(0.1, Number(editMaint) || 5),
            components: {
                ...currentBrand.components,
                mono: currentBrand.isMonocomponent && currentBrand.components.mono
                    ? {
                          name: editMonoName.trim() || currentBrand.components.mono.name,
                          formulaFactorKh: Math.max(0.1, editMonoFactorKh),
                          formulaFactorCa: Math.max(0.1, editMonoFactorCa),
                          instructions: editMonoInstructions.trim() || currentBrand.components.mono.instructions
                      }
                    : currentBrand.components.mono,
                kh: currentBrand.components.kh
                    ? {
                          name: editKhName.trim() || currentBrand.components.kh.name,
                          formulaFactor: Math.max(0.1, editKhFactor),
                          instructions: editKhInstructions.trim() || currentBrand.components.kh.instructions
                      }
                    : undefined,
                calcium: currentBrand.components.calcium
                    ? {
                          name: editCaName.trim() || currentBrand.components.calcium.name,
                          formulaFactor: Math.max(0.1, editCaFactor),
                          instructions: editCaInstructions.trim() || currentBrand.components.calcium.instructions
                      }
                    : undefined,
                magnesium: currentBrand.components.magnesium
                    ? {
                          name: editMgName.trim() || currentBrand.components.magnesium.name,
                          formulaFactor: Math.max(0.1, editMgFactor),
                          instructions: editMgInstructions.trim() || currentBrand.components.magnesium.instructions
                      }
                    : undefined
            }
        }

        const newBrandsList = saveBallingBrandConfig(updated)
        setBrands(newBrandsList)
        setSavedSuccess(true)
        toast.success(`Fórmula "${updated.name}" salva e sincronizada!`, 'Configuração Atualizada')
        setTimeout(() => setSavedSuccess(false), 3500)
    }

    function handleResetBrandDefaults() {
        if (!window.confirm(`Deseja restaurar as taxas originais de fábrica para a fórmula "${currentBrand.name}"?`)) return
        const newBrandsList = resetBallingBrandConfig(currentBrand.id)
        setBrands(newBrandsList)
        toast.info('Valores originais restaurados para esta marca.', 'Padrão Restaurado')
    }

    function handleResetAllDefaults() {
        if (!window.confirm('Deseja restaurar TODAS as marcas e fórmulas de Balling para os valores padrão de fábrica?')) return
        const newBrandsList = resetAllBallingBrands()
        setBrands(newBrandsList)
        setSelectedBrandId(newBrandsList[0].id)
        toast.info('Todas as marcas de Balling foram restauradas aos padrões originais.', 'Padrões Restaurados')
    }

    function handleCreateNewRecipe() {
        const newId = `custom_recipe_${Date.now()}`
        const count = brands.filter((b) => b.id.startsWith('custom')).length + 1
        const newBrand: BallingBrand = {
            id: newId,
            name: `Fórmula Própria ${count} (Sais P.A.)`,
            description: 'Receita customizada com diluição própria em água deionizada / reverse osmosis.',
            maintenanceSuggestedMlPer100L: 5,
            components: {
                kh: {
                    name: 'Solução KH Customizada (Bicarbonato)',
                    formulaFactor: 10.0,
                    instructions: 'Dosar no sump com circulação vigorosa.'
                },
                calcium: {
                    name: 'Solução Cálcio Customizada (Cloreto)',
                    formulaFactor: 70.0,
                    instructions: 'Separar em pelo menos 30 min da dose de KH.'
                },
                magnesium: {
                    name: 'Solução Magnésio Customizada (Cloreto + Sulfato)',
                    formulaFactor: 12.0,
                    instructions: 'Dosar antes ou junto ao cálcio.'
                }
            }
        }

        const newBrandsList = saveBallingBrandConfig(newBrand)
        setBrands(newBrandsList)
        setSelectedBrandId(newId)
        toast.success(`Nova fórmula "${newBrand.name}" criada! Ajuste os valores abaixo.`, 'Nova Fórmula')
    }

    function handleDeleteCustomRecipe() {
        if (!currentBrand.id.startsWith('custom') || DEFAULT_BALLING_BRANDS.some((b) => b.id === currentBrand.id)) return
        if (!window.confirm(`Tem certeza que deseja excluir a fórmula "${currentBrand.name}"?`)) return
        const newBrandsList = deleteCustomBallingBrand(currentBrand.id)
        setBrands(newBrandsList)
        setSelectedBrandId(newBrandsList[0]?.id || 'oceantech_ionic')
        toast.info(`Fórmula "${currentBrand.name}" removida.`, 'Fórmula Excluída')
    }

    const isCustom = currentBrand?.id.startsWith('custom')
    const isDefaultBrand = DEFAULT_BALLING_BRANDS.some((b) => b.id === currentBrand?.id)
    const isDeletableCustom = isCustom && !isDefaultBrand

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6 animate-in fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                        <FlaskConical className="h-5 w-5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-slate-900">
                            Fórmulas & Calibração do Método Balling
                        </h2>
                        <p className="text-xs text-slate-500">
                            Personalize os fatores de dosagem, marcas de referência, soluções de KH/Cálcio/Magnésio e crie fórmulas manuais para o cálculo de prescrição.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleResetAllDefaults}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition-all shadow-xs cursor-pointer"
                        title="Restaura todas as fórmulas aos padrões de fábrica"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Restaurar Todas</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleCreateNewRecipe}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all shadow-xs cursor-pointer"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Nova Fórmula Manual</span>
                    </button>
                </div>
            </div>

            {savedSuccess && (
                <div className="flex items-center gap-2 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium animate-in fade-in">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>Configuração da fórmula de Balling salva com sucesso e sincronizada!</span>
                </div>
            )}

            {/* Formula Selector Bar */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Selecione a Fórmula ou Marca para Configurar
                        </label>
                        <select
                            value={selectedBrandId}
                            onChange={(e) => setSelectedBrandId(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-hidden focus:border-sky-500 cursor-pointer shadow-xs"
                        >
                            {brands.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.name} {b.id.startsWith('custom') ? '(Customizada)' : '(Oficial)'}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-4 sm:pt-0">
                        {isCustom ? (
                            <>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
                                    <Sparkles className="h-3 w-3" />
                                    Fórmula Própria / Sais P.A.
                                </span>
                                {isDeletableCustom && (
                                    <button
                                        type="button"
                                        onClick={handleDeleteCustomRecipe}
                                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                        title="Excluir esta fórmula customizada"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                )}
                            </>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-200/70 px-2.5 py-1 rounded-full">
                                Marca Oficial de Fábrica
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-500">
                    <Info className="h-3.5 w-3.5 text-sky-600 shrink-0 mt-0.5" />
                    <span>
                        As alterações feitas aqui serão aplicadas automaticamente sempre que essa fórmula for selecionada na Calculadora de Balling do cliente.
                    </span>
                </div>
            </div>

            {/* Formula Meta: Name, Description, Maintenance Dose */}
            <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Nome da Fórmula / Marca
                        </label>
                        <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Dose Diária de Manutenção Sugerida
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="0.5"
                                step="0.5"
                                value={editMaint}
                                onChange={(e) => setEditMaint(Number(e.target.value))}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                            <span className="text-xs text-slate-500 font-semibold shrink-0">mL / 100L / dia</span>
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Descrição / Especificações Técnicas
                    </label>
                    <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Ex: Proporções balanceadas para aquários com predomínio de SPS/LPS."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                    />
                </div>
            </div>

            {/* Component Cards: Monocomponent OR KH, Ca, Mg */}
            {currentBrand?.isMonocomponent ? (
                <div className="p-4 bg-sky-50/40 border border-sky-200/80 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-sky-950 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-sky-500" />
                            Solução Monocomponente Integrada (KH + Ca + Mg)
                        </span>
                        <span className="text-[11px] font-mono text-sky-700 font-bold bg-sky-100 px-2 py-0.5 rounded">
                            Fator KH: {editMonoFactorKh} • Fator Ca: {editMonoFactorCa}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                Nome do Produto / Solução
                            </label>
                            <input
                                type="text"
                                value={editMonoName}
                                onChange={(e) => setEditMonoName(e.target.value)}
                                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                Fator Direto de KH
                            </label>
                            <input
                                type="number"
                                step="0.5"
                                min="0.1"
                                value={editMonoFactorKh}
                                onChange={(e) => setEditMonoFactorKh(Math.max(0.1, Number(e.target.value)))}
                                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-sky-900 focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                Fator Direto de Cálcio (Ca)
                            </label>
                            <input
                                type="number"
                                step="1"
                                min="0.1"
                                value={editMonoFactorCa}
                                onChange={(e) => setEditMonoFactorCa(Math.max(0.1, Number(e.target.value)))}
                                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-sky-900 focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Instruções de Dosagem para a Prescrição do Cliente
                        </label>
                        <input
                            type="text"
                            value={editMonoInstructions}
                            onChange={(e) => setEditMonoInstructions(e.target.value)}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-sky-500 focus:outline-hidden"
                        />
                    </div>
                </div>
            ) : (
            <div className="space-y-4">
                {/* 1. KH */}
                <div className="p-4 bg-indigo-50/40 border border-indigo-200/80 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-indigo-500" />
                            1. Componente Reserva Alcalina (KH)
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
                                placeholder="Ex: Bicarbonato de Sódio P.A. / Solução KH"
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
                                    step="0.1"
                                    min="0.05"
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
                                step="0.5"
                                min="0.1"
                                value={editKhFactor}
                                onChange={(e) => handleKhFactorChange(Number(e.target.value))}
                                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-indigo-900 focus:border-indigo-500 focus:outline-hidden"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Instruções de Dosagem para a Prescrição do Cliente
                        </label>
                        <input
                            type="text"
                            value={editKhInstructions}
                            onChange={(e) => setEditKhInstructions(e.target.value)}
                            placeholder="Ex: Dosar preferencialmente pela manhã em local de alto fluxo no sump."
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-indigo-500 focus:outline-hidden"
                        />
                    </div>
                </div>

                {/* 2. Calcium */}
                <div className="p-4 bg-teal-50/40 border border-teal-200/80 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-teal-950 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-teal-500" />
                            2. Componente Cálcio (Ca)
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
                                placeholder="Ex: Cloreto de Cálcio Di-hidratado P.A."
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
                            Instruções de Dosagem para a Prescrição do Cliente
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

                {/* 3. Magnesium */}
                <div className="p-4 bg-purple-50/40 border border-purple-200/80 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-purple-500" />
                            3. Componente Magnésio (Mg)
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
                                placeholder="Ex: Cloreto + Sulfato de Magnésio P.A."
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
                            Instruções de Dosagem para a Prescrição do Cliente
                        </label>
                        <input
                            type="text"
                            value={editMgInstructions}
                            onChange={(e) => setEditMgInstructions(e.target.value)}
                            placeholder="Ex: Corrija o magnésio junto ou antes do cálcio para estabilizar a água."
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:border-purple-500 focus:outline-hidden"
                        />
                    </div>
                </div>
            </div>
            )}

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div>
                    {isDefaultBrand && (
                        <button
                            type="button"
                            onClick={handleResetBrandDefaults}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-rose-600 hover:text-rose-700 font-semibold hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Restaurar Padrão desta Marca</span>
                        </button>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleSaveCurrentBrand}
                    className="flex items-center gap-2 px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer"
                >
                    <Save className="h-4 w-4" />
                    <span>Salvar Configuração desta Fórmula</span>
                </button>
            </div>
        </div>
    )
}
