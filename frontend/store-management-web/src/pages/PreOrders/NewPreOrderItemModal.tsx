import {useEffect, useRef, useState} from 'react'
import type {FormEvent, KeyboardEvent} from 'react'
import {
    PlusCircle,
    X,
    Sparkles,
    AlertCircle,
    Check,
    Percent,
    Upload,
    Trash2
} from 'lucide-react'
import type {ProductType, SubCategory} from '../../types/product'
import {searchMasterSpecies, type MasterSpecies} from '../../data/speciesMasterCatalog'
import {getAnimalImage, getSubCategoryLabel} from '../../utils/animalImages'
import {compressImage} from '../../utils/imageCompressor'

export interface DraftNewPreOrderItemPayload {
    name: string
    type: ProductType
    subCategory?: SubCategory
    imageSlug?: string | null
    barcode?: string | null
    quantity: number
    baseUnitCost: number
    salePrice: number
    notes?: string | null
    pendingImageFile?: File | null
    pendingImagePreview?: string | null
}

interface NewPreOrderItemModalProps {
    isOpen: boolean
    initialName?: string
    onClose: () => void
    onAdd: (item: DraftNewPreOrderItemPayload) => void
}

export function NewPreOrderItemModal({
    isOpen,
    initialName = '',
    onClose,
    onAdd
}: NewPreOrderItemModalProps) {
    const [name, setName] = useState('')
    const [type, setType] = useState<ProductType>('LIVING')
    const [subCategory, setSubCategory] = useState<SubCategory | ''>('')
    const [quantity, setQuantity] = useState('1')
    const [baseUnitCost, setBaseUnitCost] = useState('')
    const [salePrice, setSalePrice] = useState('')
    const [profitMargin, setProfitMargin] = useState('')
    const [lastEditedPriceField, setLastEditedPriceField] = useState<'salePrice' | 'profitMargin' | null>(null)
    const [barcode, setBarcode] = useState('')
    const [notes, setNotes] = useState('')

    const [speciesSuggestions, setSpeciesSuggestions] = useState<MasterSpecies[]>([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [selectedSpecies, setSelectedSpecies] = useState<MasterSpecies | null>(null)
    const [highlightedIndex, setHighlightedIndex] = useState(0)
    const suggestionsRef = useRef<HTMLDivElement>(null)

    const [pendingImageFile, setPendingImageFile] = useState<File | null>(null)
    const [pendingImagePreview, setPendingImagePreview] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen) {
            setName(initialName)
            setType('LIVING')
            setSubCategory('')
            setQuantity('1')
            setBaseUnitCost('')
            setSalePrice('')
            setProfitMargin('')
            setLastEditedPriceField(null)
            setBarcode('')
            setNotes('')
            setSelectedSpecies(null)
            setSpeciesSuggestions([])
            setShowSuggestions(false)
            setPendingImageFile(null)
            setPendingImagePreview(null)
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

    const autoPreviewImage =
        pendingImagePreview ||
        getAnimalImage({
            name,
            imageSlug: selectedSpecies?.imageSlug,
            subCategory: subCategory || undefined,
            type
        })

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
        setBaseUnitCost(value)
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
        const cost = Number(baseUnitCost)
        const sale = Number(value)
        if (value === '' || isNaN(sale) || isNaN(cost) || cost <= 0) return
        setProfitMargin((((sale - cost) / cost) * 100).toFixed(2))
    }

    function handleMarginChange(value: string) {
        setProfitMargin(value)
        setLastEditedPriceField('profitMargin')
        const cost = Number(baseUnitCost)
        const margin = Number(value)
        if (value === '' || isNaN(margin) || isNaN(cost) || cost <= 0) return
        setSalePrice((cost * (1 + margin / 100)).toFixed(2))
    }

    async function handleFileChange(file: File | null) {
        if (!file) return
        try {
            const compressed = await compressImage(file)
            setPendingImageFile(compressed)
            setPendingImagePreview(URL.createObjectURL(compressed))
        } catch {
            setPendingImageFile(file)
            setPendingImagePreview(URL.createObjectURL(file))
        }
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault()
        setError(null)

        const trimmedName = name.trim().replace(/\s+/g, ' ')
        if (!trimmedName) {
            setError('Informe o nome do produto ou espécie.')
            return
        }
        const qty = Number(quantity)
        if (!quantity || isNaN(qty) || qty < 1 || !Number.isInteger(qty)) {
            setError('Informe uma quantidade inteira maior ou igual a 1.')
            return
        }
        const costNum = Number(baseUnitCost || 0)
        if (isNaN(costNum) || costNum < 0) {
            setError('O custo unitário base não pode ser negativo.')
            return
        }
        const saleNum = Number(salePrice)
        if (salePrice === '' || isNaN(saleNum) || saleNum < 0) {
            setError('Informe o preço de venda para o catálogo de pré-pedidos.')
            return
        }

        onAdd({
            name: trimmedName,
            type,
            subCategory: subCategory || undefined,
            imageSlug: selectedSpecies?.imageSlug || null,
            barcode: barcode.trim() || null,
            quantity: qty,
            baseUnitCost: Number(costNum.toFixed(2)),
            salePrice: Number(saleNum.toFixed(2)),
            notes: notes.trim() || null,
            pendingImageFile,
            pendingImagePreview
        })
        onClose()
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden max-h-[92vh] flex flex-col">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                    <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                            <PlusCircle className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Novo Item no Pedido (Fora do Estoque)
                            </h3>
                            <p className="text-[11px] text-slate-500">
                                Fica isolado no pré-pedido e só entra no cadastro real de produtos quando a remessa chegar.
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
                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Nome com Autocomplete de Espécies */}
                    <div className="relative" ref={suggestionsRef}>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nome do Produto / Espécie *
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => handleNameChange(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ex: Yellow Tang (Zebrasoma flavescens), Coral Torch..."
                            autoFocus
                            className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />
                        {showSuggestions && speciesSuggestions.length > 0 && (
                            <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-52 overflow-y-auto">
                                <div className="px-3 py-1.5 bg-sky-50 border-b border-sky-100 flex items-center gap-1.5 text-[10px] font-bold text-sky-800 uppercase">
                                    <Sparkles className="h-3 w-3" />
                                    <span>Catálogo Mestre de Espécies</span>
                                </div>
                                {speciesSuggestions.map((sp, idx) => (
                                    <button
                                        key={sp.name}
                                        type="button"
                                        onClick={() => handleSelectSpecies(sp)}
                                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                            idx === highlightedIndex
                                                ? 'bg-sky-50 text-sky-900 font-semibold'
                                                : 'text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span>{sp.name}</span>
                                        <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                            {getSubCategoryLabel(sp.subCategory)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Tipo e Subcategoria */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Categoria *
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setType('LIVING')}
                                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                        type === 'LIVING'
                                            ? 'bg-sky-50 border-sky-500 text-sky-800'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    Ser-vivo
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setType('PRODUCT')}
                                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                        type === 'PRODUCT'
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-800'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    Produto
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Subcategoria
                            </label>
                            <select
                                value={subCategory}
                                onChange={(e) => setSubCategory(e.target.value as SubCategory | '')}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            >
                                <option value="">Classificação automática</option>
                                {type === 'LIVING' ? (
                                    <>
                                        <option value="CORAL">Coral / Anêmona</option>
                                        <option value="MARINE_FISH">Peixe Marinho</option>
                                        <option value="FRESHWATER_FISH">Peixe Água Doce</option>
                                        <option value="MARINE_INVERTEBRATE">Invertebrado Marinho</option>
                                        <option value="FRESHWATER_INVERTEBRATE">Invertebrado Água Doce</option>
                                        <option value="PLANT">Planta Aquática</option>
                                        <option value="OTHER_LIVING">Outro Ser-vivo</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="EQUIPMENT">Equipamento</option>
                                        <option value="SUPPLY">Suprimento / Ração</option>
                                        <option value="OTHER_PRODUCT">Outro Produto</option>
                                    </>
                                )}
                            </select>
                        </div>
                    </div>

                    {/* Quantidade, Custo Base, Margem e Preço de Venda */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Qtd. Cotada *
                            </label>
                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Custo Base (R$) *
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={baseUnitCost}
                                onChange={(e) => handleCostChange(e.target.value)}
                                placeholder="0.00"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                                <Percent className="h-3 w-3 text-slate-400" />
                                <span>Margem (%)</span>
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.1"
                                value={profitMargin}
                                onChange={(e) => handleMarginChange(e.target.value)}
                                placeholder="Ex: 100"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Preço Venda (R$) *
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={salePrice}
                                onChange={(e) => handleSaleChange(e.target.value)}
                                placeholder="0.00"
                                className="w-full px-3 py-2 bg-emerald-50/60 border border-emerald-300 rounded-xl text-sm font-mono font-bold text-emerald-900 focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                            />
                        </div>
                    </div>

                    {/* Foto do Item (Preview automático ou Upload) */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-4">
                        <div className="h-16 w-20 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {autoPreviewImage ? (
                                <img
                                    src={autoPreviewImage}
                                    alt={name || 'Preview'}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <span className="text-[10px] text-slate-400 text-center px-1">Sem foto</span>
                            )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                            <p className="text-xs font-bold text-slate-800">
                                Foto para o Catálogo de Pré-pedidos
                            </p>
                            <p className="text-[11px] text-slate-500">
                                {pendingImageFile
                                    ? `Foto personalizada selecionada (${pendingImageFile.name})`
                                    : autoPreviewImage
                                    ? 'Foto oficial da espécie detectada automaticamente (você pode substituir abaixo).'
                                    : 'Envie uma foto opcional para exibir no encarte e no Portal do Cliente.'}
                            </p>
                            <div className="flex items-center gap-2">
                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer">
                                    <Upload className="h-3.5 w-3.5 text-sky-600" />
                                    <span>{pendingImageFile ? 'Trocar Foto' : 'Enviar Foto'}</span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        className="hidden"
                                        onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                                    />
                                </label>
                                {pendingImageFile && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPendingImageFile(null)
                                            setPendingImagePreview(null)
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                        <span>Remover</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Observação e Código de Barras (opcional) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Observação (ex: Tamanho M, Casal)
                            </label>
                            <input
                                type="text"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Ex: Tamanho M/G, Muda 2 bocas..."
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Código de Barras (Opcional)
                            </label>
                            <input
                                type="text"
                                value={barcode}
                                onChange={(e) => setBarcode(e.target.value)}
                                placeholder="Gerado automaticamente na chegada"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                            <Check className="h-4 w-4" />
                            <span>Adicionar ao Pedido</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default NewPreOrderItemModal
