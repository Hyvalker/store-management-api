import {useEffect, useRef, useState} from 'react'
import type {FormEvent, KeyboardEvent} from 'react'
import {
    PlusCircle,
    X,
    Sparkles,
    AlertCircle,
    Check,
    Percent
} from 'lucide-react'
import {createProduct, generateInternalBarcode} from '../../services/productService'
import type {CreateProductRequest, Product, ProductType, SubCategory} from '../../types/product'
import {searchMasterSpecies, type MasterSpecies} from '../../data/speciesMasterCatalog'
import {getSubCategoryLabel} from '../../utils/animalImages'
import {useToast} from '../../contexts/ToastContext'

interface QuickCreateProductModalProps {
    isOpen: boolean
    initialName?: string
    onClose: () => void
    onCreated: (product: Product) => void
}

export function QuickCreateProductModal({
    isOpen,
    initialName = '',
    onClose,
    onCreated
}: QuickCreateProductModalProps) {
    const {toast} = useToast()

    const [name, setName] = useState('')
    const [type, setType] = useState<ProductType>('LIVING')
    const [subCategory, setSubCategory] = useState<SubCategory | ''>('')
    const [barcode, setBarcode] = useState('')
    const [costPrice, setCostPrice] = useState('')
    const [salePrice, setSalePrice] = useState('')
    const [profitMargin, setProfitMargin] = useState('')
    const [lastEditedPriceField, setLastEditedPriceField] = useState<'salePrice' | 'profitMargin' | null>(null)

    const [speciesSuggestions, setSpeciesSuggestions] = useState<MasterSpecies[]>([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [selectedSpecies, setSelectedSpecies] = useState<MasterSpecies | null>(null)
    const [highlightedIndex, setHighlightedIndex] = useState(0)
    const suggestionsRef = useRef<HTMLDivElement>(null)

    const [generatingBarcode, setGeneratingBarcode] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen) {
            setName(initialName)
            setType('LIVING')
            setSubCategory('')
            setBarcode('')
            setCostPrice('')
            setSalePrice('')
            setProfitMargin('')
            setLastEditedPriceField(null)
            setSelectedSpecies(null)
            setSpeciesSuggestions([])
            setShowSuggestions(false)
            setError(null)
        }
    }, [isOpen, initialName])

    useEffect(() => {
        function handleClickOutside(evt: MouseEvent) {
            if (suggestionsRef.current && !suggestionsRef.current.contains(evt.target as Node)) {
                setShowSuggestions(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    if (!isOpen) return null

    function handleNameChange(val: string) {
        setName(val)
        if (selectedSpecies && val !== selectedSpecies.name) {
            setSelectedSpecies(null)
        }
        if (val.trim().length >= 2) {
            const results = searchMasterSpecies(val, 6)
            setSpeciesSuggestions(results)
            setShowSuggestions(results.length > 0)
            setHighlightedIndex(0)
        } else {
            setSpeciesSuggestions([])
            setShowSuggestions(false)
        }
    }

    function handleSelectSpecies(sp: MasterSpecies) {
        setName(sp.name)
        setType('LIVING')
        setSubCategory(sp.subCategory)
        setSelectedSpecies(sp)
        setShowSuggestions(false)
    }

    function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (!showSuggestions || speciesSuggestions.length === 0) return

        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setHighlightedIndex((prev) => (prev + 1) % speciesSuggestions.length)
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHighlightedIndex((prev) => (prev - 1 + speciesSuggestions.length) % speciesSuggestions.length)
        } else if (e.key === 'Enter' && speciesSuggestions[highlightedIndex]) {
            e.preventDefault()
            handleSelectSpecies(speciesSuggestions[highlightedIndex])
        } else if (e.key === 'Escape') {
            setShowSuggestions(false)
        }
    }

    function handleCostChange(value: string) {
        setCostPrice(value)
        const cost = Number(value)
        if (value === '' || isNaN(cost) || cost <= 0) return

        if (lastEditedPriceField === 'salePrice' && salePrice !== '') {
            const sale = Number(salePrice)
            if (!isNaN(sale) && sale >= 0) {
                setProfitMargin((((sale - cost) / cost) * 100).toFixed(2))
            }
        } else if (lastEditedPriceField === 'profitMargin' && profitMargin !== '') {
            const margin = Number(profitMargin)
            if (!isNaN(margin) && margin >= 0) {
                setSalePrice((cost * (1 + margin / 100)).toFixed(2))
            }
        }
    }

    function handleSaleChange(value: string) {
        setSalePrice(value)
        setLastEditedPriceField('salePrice')
        const cost = Number(costPrice)
        const sale = Number(value)
        if (costPrice === '' || isNaN(cost) || cost <= 0 || value === '' || isNaN(sale) || sale < 0) return
        setProfitMargin((((sale - cost) / cost) * 100).toFixed(2))
    }

    function handleMarginChange(value: string) {
        setProfitMargin(value)
        setLastEditedPriceField('profitMargin')
        const cost = Number(costPrice)
        const margin = Number(value)
        if (costPrice === '' || isNaN(cost) || cost <= 0 || value === '' || isNaN(margin) || margin < 0) return
        setSalePrice((cost * (1 + margin / 100)).toFixed(2))
    }

    async function handleGenerateBarcode() {
        setGeneratingBarcode(true)
        try {
            const code = await generateInternalBarcode()
            setBarcode(code)
        } catch {
            toast.error('Não foi possível gerar código automático.', 'Erro')
        } finally {
            setGeneratingBarcode(false)
        }
    }

    async function handleSubmit(e: FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const matchedSpecies =
                type === 'LIVING'
                    ? selectedSpecies || searchMasterSpecies(name.trim(), 1)[0]
                    : null

            const resolvedSubCategory: SubCategory | undefined =
                subCategory !== ''
                    ? subCategory
                    : type === 'LIVING'
                    ? matchedSpecies?.subCategory
                    : undefined

            const resolvedImageSlug = type === 'LIVING' ? matchedSpecies?.imageSlug : undefined

            const cost = Number(costPrice)
            const payload: CreateProductRequest = {
                name: name.trim(),
                type,
                subCategory: resolvedSubCategory,
                imageSlug: resolvedImageSlug,
                // Estoque inicial 0: a própria remessa adicionará a quantidade recebida ao ser concluída!
                quantity: 0,
                costPrice: cost,
                barcode: barcode.trim() || null
            }

            if (cost === 0) {
                payload.salePrice = Number(salePrice || 0)
            } else if (lastEditedPriceField === 'salePrice' && salePrice !== '' && Number(salePrice) >= 0) {
                payload.salePrice = Number(salePrice)
            } else if (profitMargin !== '' && Number(profitMargin) >= 0) {
                payload.profitMargin = Number(profitMargin)
            } else if (salePrice !== '' && Number(salePrice) >= 0) {
                payload.salePrice = Number(salePrice)
            }

            const created = await createProduct(payload)
            toast.success(`"${created.name}" criado e adicionado à remessa!`, 'Cadastro Rápido')
            onCreated(created)
            onClose()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const msg = data?.message || data?.error || 'Não foi possível cadastrar o produto.'
            setError(msg)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden max-h-[92vh] flex flex-col">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                            <PlusCircle className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Cadastro Rápido de Produto / Ser-vivo
                            </h3>
                            <p className="text-xs text-slate-500">
                                O item nasce com estoque 0 e será adicionado automaticamente à tabela desta remessa.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2 relative" ref={suggestionsRef}>
                            <label htmlFor="quick-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Nome do Item <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="quick-name"
                                type="text"
                                required
                                value={name}
                                onChange={(e) => handleNameChange(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Ex: Peixe-palhaço Comum (Amphiprion ocellaris)"
                                autoComplete="off"
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-medium"
                            />
                            {showSuggestions && speciesSuggestions.length > 0 && (
                                <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                                    {speciesSuggestions.map((sp, idx) => (
                                        <button
                                            key={sp.id}
                                            type="button"
                                            onClick={() => handleSelectSpecies(sp)}
                                            onMouseEnter={() => setHighlightedIndex(idx)}
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs cursor-pointer ${
                                                idx === highlightedIndex ? 'bg-sky-50 text-slate-900' : 'hover:bg-slate-50'
                                            }`}
                                        >
                                            <div>
                                                <span className="font-bold text-slate-900">{sp.commonName}</span>{' '}
                                                <span className="italic text-slate-500">({sp.scientificName})</span>
                                            </div>
                                            <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                                                {getSubCategoryLabel(sp.subCategory)}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                            {selectedSpecies && (
                                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] font-medium text-emerald-800">
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>Espécie oficial reconhecida ({getSubCategoryLabel(selectedSpecies.subCategory)})</span>
                                </div>
                            )}
                        </div>

                        <div>
                            <label htmlFor="quick-type" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Tipo <span className="text-rose-500">*</span>
                            </label>
                            <select
                                id="quick-type"
                                value={type}
                                onChange={(e) => {
                                    setType(e.target.value as ProductType)
                                    setSubCategory('')
                                }}
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 font-medium"
                            >
                                <option value="LIVING">Ser-vivo</option>
                                <option value="PRODUCT">Produto</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="quick-subcategory" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Subcategoria (Opcional)
                            </label>
                            <select
                                id="quick-subcategory"
                                value={subCategory}
                                onChange={(e) => setSubCategory(e.target.value as SubCategory | '')}
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 font-medium"
                            >
                                <option value="">Automática pelo Nome</option>
                                {type === 'LIVING' ? (
                                    <>
                                        <option value="CORAL">Corais & Anêmonas</option>
                                        <option value="MARINE_FISH">Peixes Marinhos</option>
                                        <option value="FRESHWATER_FISH">Peixes de Água Doce</option>
                                        <option value="MARINE_INVERTEBRATE">Invertebrados Marinhos</option>
                                        <option value="FRESHWATER_INVERTEBRATE">Invertebrados de Água Doce</option>
                                        <option value="PLANT">Plantas Aquáticas</option>
                                        <option value="OTHER_LIVING">Outros Seres Vivos</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="EQUIPMENT">Equipamentos</option>
                                        <option value="SUPPLY">Suprimentos & Alimentos</option>
                                        <option value="OTHER_PRODUCT">Outros Produtos</option>
                                    </>
                                )}
                            </select>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="quick-barcode" className="block text-xs font-semibold text-slate-700">
                                    Código de Barras (Opcional)
                                </label>
                                <button
                                    type="button"
                                    onClick={handleGenerateBarcode}
                                    disabled={generatingBarcode}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
                                >
                                    <Sparkles className="h-3 w-3" />
                                    <span>{generatingBarcode ? 'Gerando...' : 'Gerar'}</span>
                                </button>
                            </div>
                            <input
                                id="quick-barcode"
                                type="text"
                                value={barcode}
                                onChange={(e) => setBarcode(e.target.value)}
                                placeholder="Automático se vazio"
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:bg-white focus:border-sky-500"
                            />
                        </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="quick-cost" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Custo Base (R$) <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="quick-cost"
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                value={costPrice}
                                onChange={(e) => handleCostChange(e.target.value)}
                                placeholder="0,00"
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-semibold focus:border-sky-500"
                            />
                        </div>

                        <div>
                            <label htmlFor="quick-margin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Margem (%)
                            </label>
                            <div className="relative">
                                <input
                                    id="quick-margin"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={profitMargin}
                                    onChange={(e) => handleMarginChange(e.target.value)}
                                    placeholder="Ex: 80"
                                    className="w-full px-3 py-2 pr-8 bg-white border border-slate-300 rounded-xl text-sm font-semibold focus:border-sky-500"
                                />
                                <Percent className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="quick-sale" className="block text-xs font-bold text-sky-700 mb-1.5">
                                Preço de Venda (R$) <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="quick-sale"
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                value={salePrice}
                                onChange={(e) => handleSaleChange(e.target.value)}
                                placeholder="0,00"
                                className="w-full px-3 py-2 bg-sky-50/50 border-2 border-sky-500 rounded-xl text-sm font-bold text-slate-900"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                        >
                            <PlusCircle className="h-4 w-4" />
                            <span>{loading ? 'Cadastrando...' : 'Criar e Adicionar à Remessa'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default QuickCreateProductModal
