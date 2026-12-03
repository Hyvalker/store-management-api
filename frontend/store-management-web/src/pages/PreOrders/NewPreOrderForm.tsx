import {useEffect, useMemo, useRef, useState} from 'react'
import type {KeyboardEvent} from 'react'
import {
    Building2,
    Plus,
    PlusCircle,
    Search,
    Fish,
    Package,
    Trash2,
    Save,
    AlertTriangle,
    AlertCircle,
    X,
    Upload,
    Calendar,
    Calculator,
    ImageOff
} from 'lucide-react'
import {
    createPreOrder,
    updatePreOrder,
    uploadPreOrderItemImage,
    deletePreOrderItemImage
} from '../../services/preOrderService'
import type {Product, ProductType, SubCategory} from '../../types/product'
import type {Supplier} from '../../types/supplier'
import type {PreOrder, CreatePreOrderRequest} from '../../types/preOrder'
import {matchesSearch} from '../../utils/searchUtils'
import {getAnimalImage, getSubCategoryLabel} from '../../utils/animalImages'
import {compressImage} from '../../utils/imageCompressor'
import {useToast} from '../../contexts/ToastContext'
import SupplierFormModal from '../Suppliers/SupplierFormModal'
import NewPreOrderItemModal, {type DraftNewPreOrderItemPayload} from './NewPreOrderItemModal'

interface DraftPreOrderItem {
    rowKey: string
    id?: number | null
    productId?: number | null
    name: string
    type: ProductType
    subCategory?: SubCategory
    imageSlug?: string | null
    barcode?: string | null
    notes?: string | null
    quantity: string
    baseUnitCost: string
    salePrice: string
    profitMargin: string
    pendingImageFile?: File | null
    pendingImagePreview?: string | null
}

interface NewPreOrderFormProps {
    suppliers: Supplier[]
    products: Product[]
    editingPreOrder?: PreOrder | null
    onSupplierCreated: (supplier: Supplier) => void
    onCancelEdit?: () => void
    onSuccess: (saved: PreOrder) => void
}

function formatCurrency(value: number): string {
    return `R$ ${Number(value || 0).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`
}

function parseNonNegative(val: string): number {
    const num = Number(val)
    if (!val || isNaN(num) || num < 0) return 0
    return num
}

export function NewPreOrderForm({
    suppliers,
    products,
    editingPreOrder,
    onSupplierCreated,
    onCancelEdit,
    onSuccess
}: NewPreOrderFormProps) {
    const {toast} = useToast()

    // Cabeçalho
    const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
    const [supplierSearch, setSupplierSearch] = useState('')
    const [showSupplierDropdown, setShowSupplierDropdown] = useState(false)
    const [supplierHighlightIdx, setSupplierHighlightIdx] = useState(0)
    const supplierBoxRef = useRef<HTMLDivElement>(null)

    const [title, setTitle] = useState('')
    const [expectedArrivalDate, setExpectedArrivalDate] = useState('')
    const [freightCost, setFreightCost] = useState('0')
    const [otherCosts, setOtherCosts] = useState('0')
    const [notes, setNotes] = useState('')

    // Itens
    const [items, setItems] = useState<DraftPreOrderItem[]>([])

    // Autocomplete de produtos existentes no catálogo
    const [productSearch, setProductSearch] = useState('')
    const [productTypeFilter, setProductTypeFilter] = useState<'ALL' | 'LIVING' | 'PRODUCT'>('ALL')
    const [showProductDropdown, setShowProductDropdown] = useState(false)
    const [productHighlightIdx, setProductHighlightIdx] = useState(0)
    const productBoxRef = useRef<HTMLDivElement>(null)

    // Modais inline
    const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false)
    const [isNewItemModalOpen, setIsNewItemModalOpen] = useState(false)

    // Submissão e upload de foto
    const [submitting, setSubmitting] = useState(false)
    const [uploadingRowKey, setUploadingRowKey] = useState<string | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    useEffect(() => {
        if (editingPreOrder) {
            const matchedSupplier = suppliers.find((s) => s.id === editingPreOrder.supplierId) || {
                id: editingPreOrder.supplierId,
                name: editingPreOrder.supplierName,
                document: editingPreOrder.supplierDocument ?? null,
                phone: null,
                email: null,
                notes: null,
                active: true,
                createdAt: editingPreOrder.createdAt,
                updatedAt: null
            }
            setSelectedSupplier(matchedSupplier)
            setSupplierSearch(matchedSupplier.name)
            setTitle(editingPreOrder.title || '')
            setExpectedArrivalDate(editingPreOrder.expectedArrivalDate || '')
            setFreightCost(String(editingPreOrder.freightCost ?? 0))
            setOtherCosts(String(editingPreOrder.otherCosts ?? 0))
            setNotes(editingPreOrder.notes || '')

            setItems(
                editingPreOrder.items.map((it, idx) => ({
                    rowKey: `existing-${it.id}-${idx}`,
                    id: it.id,
                    productId: it.productId ?? null,
                    name: it.name,
                    type: it.type,
                    subCategory: it.subCategory,
                    imageSlug: it.imageSlug ?? null,
                    barcode: it.barcode ?? null,
                    notes: it.notes ?? null,
                    quantity: String(it.quantity),
                    baseUnitCost: String(it.baseUnitCost),
                    salePrice: String(it.salePrice),
                    profitMargin: it.profitMargin != null ? String(it.profitMargin) : ''
                }))
            )
            setFormError(null)
        } else {
            setSelectedSupplier(null)
            setSupplierSearch('')
            setTitle('')
            setExpectedArrivalDate('')
            setFreightCost('0')
            setOtherCosts('0')
            setNotes('')
            setItems([])
            setFormError(null)
        }
    }, [editingPreOrder, suppliers])

    useEffect(() => {
        function handleOutside(e: MouseEvent) {
            if (supplierBoxRef.current && !supplierBoxRef.current.contains(e.target as Node)) {
                setShowSupplierDropdown(false)
            }
            if (productBoxRef.current && !productBoxRef.current.contains(e.target as Node)) {
                setShowProductDropdown(false)
            }
        }
        document.addEventListener('mousedown', handleOutside)
        return () => document.removeEventListener('mousedown', handleOutside)
    }, [])

    const filteredSuppliers = useMemo(() => {
        const active = suppliers.filter((s) => s.active)
        if (!supplierSearch.trim()) return active.slice(0, 8)
        return active
            .filter((s) => matchesSearch(s.name, supplierSearch, s.document || undefined))
            .slice(0, 8)
    }, [suppliers, supplierSearch])

    const filteredCatalogProducts = useMemo(() => {
        return products
            .filter((p) => {
                if (!p.active) return false
                if (productTypeFilter !== 'ALL' && p.type !== productTypeFilter) return false
                if (!productSearch.trim()) return true
                return matchesSearch(p.name, productSearch, p.barcode || undefined)
            })
            .slice(0, 10)
    }, [products, productSearch, productTypeFilter])

    // Rateio pró-rata em tempo real (idêntico ao backend e às Remessas)
    const liveCalculation = useMemo(() => {
        const freight = parseNonNegative(freightCost)
        const others = parseNonNegative(otherCosts)
        const extraTotal = freight + others

        const parsedRows = items.map((row) => {
            const qty = Math.max(0, Math.floor(Number(row.quantity) || 0))
            const baseCost = parseNonNegative(row.baseUnitCost)
            const sale = parseNonNegative(row.salePrice)
            return {
                row,
                qty,
                baseCost,
                sale,
                lineBaseTotal: baseCost * qty
            }
        })

        const productsTotal = parsedRows.reduce((sum, r) => sum + r.lineBaseTotal, 0)
        const totalUnits = parsedRows.reduce((sum, r) => sum + r.qty, 0)
        const estimatedRevenue = parsedRows.reduce((sum, r) => sum + r.sale * r.qty, 0)

        const byRowKey = new Map<string, {effectiveUnitCost: number; extraPerUnit: number; weightPct: number; marginPct: number | null}>()

        for (const r of parsedRows) {
            let effectiveUnitCost = r.baseCost
            let extraPerUnit = 0
            let weightPct = 0

            if (r.qty > 0) {
                const weight =
                    productsTotal > 0
                        ? r.lineBaseTotal / productsTotal
                        : totalUnits > 0
                        ? r.qty / totalUnits
                        : 0
                weightPct = weight * 100
                if (extraTotal > 0) {
                    extraPerUnit = (extraTotal * weight) / r.qty
                    effectiveUnitCost = Number((r.baseCost + extraPerUnit).toFixed(2))
                }
            }

            const marginPct =
                effectiveUnitCost > 0
                    ? Number((((r.sale - effectiveUnitCost) / effectiveUnitCost) * 100).toFixed(1))
                    : null

            byRowKey.set(r.row.rowKey, {
                effectiveUnitCost,
                extraPerUnit,
                weightPct,
                marginPct
            })
        }

        return {
            productsTotal: Number(productsTotal.toFixed(2)),
            extraTotal: Number(extraTotal.toFixed(2)),
            totalAmount: Number((productsTotal + extraTotal).toFixed(2)),
            estimatedRevenue: Number(estimatedRevenue.toFixed(2)),
            totalUnits,
            byRowKey
        }
    }, [items, freightCost, otherCosts])

    function handleSelectSupplier(sup: Supplier) {
        setSelectedSupplier(sup)
        setSupplierSearch(sup.name)
        setShowSupplierDropdown(false)
    }

    function handleSupplierKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (!showSupplierDropdown || filteredSuppliers.length === 0) return
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setSupplierHighlightIdx((prev) => (prev + 1) % filteredSuppliers.length)
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSupplierHighlightIdx((prev) => (prev - 1 + filteredSuppliers.length) % filteredSuppliers.length)
        } else if (e.key === 'Enter' && filteredSuppliers[supplierHighlightIdx]) {
            e.preventDefault()
            handleSelectSupplier(filteredSuppliers[supplierHighlightIdx])
        } else if (e.key === 'Escape') {
            setShowSupplierDropdown(false)
        }
    }

    function addExistingProductToPreOrder(product: Product) {
        const existingIdx = items.findIndex((it) => it.productId === product.id)
        if (existingIdx >= 0) {
            setItems((prev) =>
                prev.map((it, i) =>
                    i === existingIdx
                        ? {...it, quantity: String((Number(it.quantity) || 0) + 1)}
                        : it
                )
            )
            toast.info(`Quantidade de "${product.name}" incrementada.`, 'Item já na Lista')
        } else {
            const cost = Number(product.costPrice || 0)
            const sale = Number(product.salePrice || 0)
            const margin = cost > 0 ? (((sale - cost) / cost) * 100).toFixed(1) : ''

            setItems((prev) => [
                ...prev,
                {
                    rowKey: `prod-${product.id}-${Date.now()}`,
                    productId: product.id,
                    name: product.name,
                    type: product.type,
                    subCategory: product.subCategory,
                    imageSlug: product.imageSlug ?? null,
                    barcode: product.barcode ?? null,
                    notes: null,
                    quantity: '1',
                    baseUnitCost: cost > 0 ? cost.toFixed(2) : '0',
                    salePrice: sale > 0 ? sale.toFixed(2) : '0',
                    profitMargin: margin
                }
            ])
        }
        setProductSearch('')
        setShowProductDropdown(false)
    }

    function addNewIsolatedItem(payload: DraftNewPreOrderItemPayload) {
        const margin =
            payload.baseUnitCost > 0
                ? (((payload.salePrice - payload.baseUnitCost) / payload.baseUnitCost) * 100).toFixed(1)
                : ''
        setItems((prev) => [
            ...prev,
            {
                rowKey: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                productId: null,
                name: payload.name,
                type: payload.type,
                subCategory: payload.subCategory,
                imageSlug: payload.imageSlug ?? null,
                barcode: payload.barcode ?? null,
                notes: payload.notes ?? null,
                quantity: String(payload.quantity),
                baseUnitCost: payload.baseUnitCost.toFixed(2),
                salePrice: payload.salePrice.toFixed(2),
                profitMargin: margin,
                pendingImageFile: payload.pendingImageFile ?? null,
                pendingImagePreview: payload.pendingImagePreview ?? null
            }
        ])
    }

    function handleProductKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (!showProductDropdown || filteredCatalogProducts.length === 0) return
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setProductHighlightIdx((prev) => (prev + 1) % filteredCatalogProducts.length)
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setProductHighlightIdx(
                (prev) => (prev - 1 + filteredCatalogProducts.length) % filteredCatalogProducts.length
            )
        } else if (e.key === 'Enter' && filteredCatalogProducts[productHighlightIdx]) {
            e.preventDefault()
            addExistingProductToPreOrder(filteredCatalogProducts[productHighlightIdx])
        } else if (e.key === 'Escape') {
            setShowProductDropdown(false)
        }
    }

    function updateRow(rowKey: string, patch: Partial<DraftPreOrderItem>) {
        setItems((prev) => prev.map((it) => (it.rowKey === rowKey ? {...it, ...patch} : it)))
    }

    function handleRowMarginChange(rowKey: string, marginVal: string) {
        const calc = liveCalculation.byRowKey.get(rowKey)
        const baseForMargin = calc?.effectiveUnitCost || 0
        const marginNum = Number(marginVal)
        if (marginVal !== '' && !isNaN(marginNum) && marginNum >= 0 && baseForMargin > 0) {
            const newSale = (baseForMargin * (1 + marginNum / 100)).toFixed(2)
            updateRow(rowKey, {profitMargin: marginVal, salePrice: newSale})
        } else {
            updateRow(rowKey, {profitMargin: marginVal})
        }
    }

    function handleRowSalePriceChange(rowKey: string, saleVal: string) {
        const calc = liveCalculation.byRowKey.get(rowKey)
        const baseForMargin = calc?.effectiveUnitCost || 0
        const saleNum = Number(saleVal)
        if (saleVal !== '' && !isNaN(saleNum) && saleNum >= 0 && baseForMargin > 0) {
            const newMargin = (((saleNum - baseForMargin) / baseForMargin) * 100).toFixed(1)
            updateRow(rowKey, {salePrice: saleVal, profitMargin: newMargin})
        } else {
            updateRow(rowKey, {salePrice: saleVal})
        }
    }

    async function handleRowImageUpload(row: DraftPreOrderItem, file: File | null) {
        if (!file) return
        setUploadingRowKey(row.rowKey)
        try {
            const compressed = await compressImage(file)
            if (row.id) {
                // Item já salvo no banco -> envia imediatamente
                const updatedItem = await uploadPreOrderItemImage(row.id, compressed)
                updateRow(row.rowKey, {
                    imageSlug: updatedItem.imageSlug ?? null,
                    pendingImageFile: null,
                    pendingImagePreview: null
                })
                toast.success(`Foto de "${row.name}" atualizada!`, 'Imagem Salva')
            } else {
                // Item ainda em rascunho -> guarda em memória para subir automaticamente ao salvar o pedido
                updateRow(row.rowKey, {
                    pendingImageFile: compressed,
                    pendingImagePreview: URL.createObjectURL(compressed)
                })
                toast.info(`Foto preparada para "${row.name}". Será enviada ao salvar o pedido.`, 'Foto Anexada')
            }
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            toast.error(data?.message || data?.error || 'Não foi possível enviar a foto.', 'Erro na Imagem')
        } finally {
            setUploadingRowKey(null)
        }
    }

    async function handleRowImageRemove(row: DraftPreOrderItem) {
        if (row.pendingImageFile) {
            updateRow(row.rowKey, {pendingImageFile: null, pendingImagePreview: null})
            return
        }
        if (row.id && row.imageSlug?.startsWith('/api/pre-orders/')) {
            setUploadingRowKey(row.rowKey)
            try {
                await deletePreOrderItemImage(row.id)
                updateRow(row.rowKey, {imageSlug: 'none'})
                toast.info(`Foto removida de "${row.name}".`, 'Imagem Removida')
            } catch {
                toast.error('Não foi possível remover a imagem.', 'Erro')
            } finally {
                setUploadingRowKey(null)
            }
        }
    }

    async function handleSavePreOrder() {
        setFormError(null)

        if (!selectedSupplier) {
            setFormError('Selecione um fornecedor para o pedido.')
            return
        }
        if (items.length === 0) {
            setFormError('Adicione pelo menos um item ao pedido.')
            return
        }

        for (const it of items) {
            const qty = Number(it.quantity)
            if (!it.quantity || isNaN(qty) || qty < 1 || !Number.isInteger(qty)) {
                setFormError(`Informe uma quantidade válida (>= 1) para "${it.name}".`)
                return
            }
            if (it.baseUnitCost === '' || isNaN(Number(it.baseUnitCost)) || Number(it.baseUnitCost) < 0) {
                setFormError(`Informe um custo base válido para "${it.name}".`)
                return
            }
            if (it.salePrice === '' || isNaN(Number(it.salePrice)) || Number(it.salePrice) < 0) {
                setFormError(`Informe um preço de venda válido para "${it.name}".`)
                return
            }
        }

        setSubmitting(true)
        try {
            const payload: CreatePreOrderRequest = {
                title: title.trim() || null,
                supplierId: selectedSupplier.id,
                expectedArrivalDate: expectedArrivalDate || null,
                freightCost: parseNonNegative(freightCost),
                otherCosts: parseNonNegative(otherCosts),
                notes: notes.trim() || null,
                items: items.map((it) => ({
                    id: it.id ?? null,
                    productId: it.productId ?? null,
                    name: it.name,
                    type: it.type,
                    subCategory: it.subCategory,
                    imageSlug: it.imageSlug ?? null,
                    barcode: it.barcode ?? null,
                    quantity: Number(it.quantity),
                    baseUnitCost: Number(parseNonNegative(it.baseUnitCost).toFixed(2)),
                    salePrice: Number(parseNonNegative(it.salePrice).toFixed(2)),
                    notes: it.notes ?? null
                }))
            }

            let saved = editingPreOrder
                ? await updatePreOrder(editingPreOrder.id, payload)
                : await createPreOrder(payload)

            // Faz upload automático das fotos anexadas em itens novos (mesma ordem do payload)
            let uploadedCount = 0
            for (let i = 0; i < items.length; i++) {
                const pendingFile = items[i].pendingImageFile
                const persistedItem = saved.items[i]
                if (pendingFile && persistedItem?.id) {
                    try {
                        const updatedItem = await uploadPreOrderItemImage(persistedItem.id, pendingFile)
                        saved = {
                            ...saved,
                            items: saved.items.map((x) => (x.id === updatedItem.id ? updatedItem : x))
                        }
                        uploadedCount++
                    } catch {
                        toast.warning(
                            `O pedido foi salvo, mas falhou o envio da foto de "${items[i].name}".`,
                            'Aviso de Imagem'
                        )
                    }
                }
            }

            toast.success(
                editingPreOrder
                    ? `Pedido #${saved.id} atualizado com sucesso!${uploadedCount > 0 ? ` (${uploadedCount} foto(s) enviada(s))` : ''}`
                    : `Pedido #${saved.id} criado e já disponível no Catálogo de Pré-pedidos e Portal do Cliente!`,
                'Pedido Salvo'
            )

            if (!editingPreOrder) {
                setSelectedSupplier(null)
                setSupplierSearch('')
                setTitle('')
                setExpectedArrivalDate('')
                setFreightCost('0')
                setOtherCosts('0')
                setNotes('')
                setItems([])
            }

            onSuccess(saved)
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const msg = data?.message || data?.error || 'Não foi possível salvar o pedido.'
            setFormError(msg)
            toast.error(msg, 'Erro ao Salvar')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="space-y-5">
            {editingPreOrder && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                    <span>
                        <strong>Editando Pedido #{editingPreOrder.id}</strong> — Ajuste itens, custos, fotos ou preços antes da chegada.
                    </span>
                    {onCancelEdit && (
                        <button
                            type="button"
                            onClick={onCancelEdit}
                            className="px-3 py-1 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                            Cancelar Edição
                        </button>
                    )}
                </div>
            )}

            {formError && (
                <div className="flex items-center gap-2 p-3.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>{formError}</span>
                </div>
            )}

            {/* 1. Cabeçalho do Pedido (Fornecedor, Previsão e Custos para Rateio) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Building2 className="h-4 w-4 text-sky-600" />
                    <h2 className="text-sm font-bold text-slate-900">
                        1. Dados da Cotação / Fornecedor & Rateio
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* Fornecedor Autocomplete */}
                    <div className="md:col-span-5 relative" ref={supplierBoxRef}>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Fornecedor *
                        </label>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                <input
                                    type="text"
                                    value={supplierSearch}
                                    onFocus={() => setShowSupplierDropdown(true)}
                                    onChange={(e) => {
                                        setSupplierSearch(e.target.value)
                                        setSelectedSupplier(null)
                                        setShowSupplierDropdown(true)
                                        setSupplierHighlightIdx(0)
                                    }}
                                    onKeyDown={handleSupplierKeyDown}
                                    placeholder="Buscar fornecedor por nome ou CNPJ..."
                                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                                {selectedSupplier && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedSupplier(null)
                                            setSupplierSearch('')
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsSupplierModalOpen(true)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold shrink-0 cursor-pointer"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Novo</span>
                            </button>
                        </div>

                        {showSupplierDropdown && filteredSuppliers.length > 0 && (
                            <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-52 overflow-y-auto">
                                {filteredSuppliers.map((sup, idx) => (
                                    <button
                                        key={sup.id}
                                        type="button"
                                        onClick={() => handleSelectSupplier(sup)}
                                        className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                            idx === supplierHighlightIdx
                                                ? 'bg-sky-50 text-sky-900 font-bold'
                                                : 'text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span>{sup.name}</span>
                                        {sup.document && (
                                            <span className="text-[10px] font-mono text-slate-400">{sup.document}</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Título / Identificação */}
                    <div className="md:col-span-4">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Identificação / Título (Opcional)
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Ex: Lote Marinhos Dezembro"
                            className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />
                    </div>

                    {/* Data Prevista */}
                    <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>Previsão de Chegada</span>
                        </label>
                        <input
                            type="date"
                            value={expectedArrivalDate}
                            onChange={(e) => setExpectedArrivalDate(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />
                    </div>

                    {/* Frete */}
                    <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Frete Cotado (R$)
                        </label>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={freightCost}
                            onChange={(e) => setFreightCost(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />
                    </div>

                    {/* Outros Custos */}
                    <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Outros Custos (Isopor/Taxas)
                        </label>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={otherCosts}
                            onChange={(e) => setOtherCosts(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />
                    </div>

                    {/* Observações */}
                    <div className="md:col-span-6">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Observações Internas
                        </label>
                        <input
                            type="text"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Ex: Cotação sujeita a disponibilidade de embarque..."
                            className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />
                    </div>
                </div>

                {/* Live KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-[10px] font-bold uppercase text-slate-500">Custo dos Produtos</p>
                        <p className="text-base font-extrabold font-mono text-slate-900 mt-0.5">
                            {formatCurrency(liveCalculation.productsTotal)}
                        </p>
                        <p className="text-[10px] text-slate-400">{liveCalculation.totalUnits} unidade(s)</p>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
                        <p className="text-[10px] font-bold uppercase text-amber-800">Frete + Extras (Rateio)</p>
                        <p className="text-base font-extrabold font-mono text-amber-800 mt-0.5">
                            {formatCurrency(liveCalculation.extraTotal)}
                        </p>
                        <p className="text-[10px] text-amber-700/80">Rateado proporcionalmente</p>
                    </div>
                    <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                        <p className="text-[10px] font-bold uppercase text-sky-800">Total Cotado (Pré-Remessa)</p>
                        <p className="text-base font-black font-mono text-sky-950 mt-0.5">
                            {formatCurrency(liveCalculation.totalAmount)}
                        </p>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                        <p className="text-[10px] font-bold uppercase text-emerald-800">Receita Estimada de Venda</p>
                        <p className="text-base font-black font-mono text-emerald-800 mt-0.5">
                            {formatCurrency(liveCalculation.estimatedRevenue)}
                        </p>
                    </div>
                </div>
            </div>

            {/* 2. Adicionar Itens ao Pedido */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-sky-600" />
                        <h2 className="text-sm font-bold text-slate-900">
                            2. Itens do Pedido (Cotação, Fotos & Preço de Venda)
                        </h2>
                        <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                            {items.length} {items.length === 1 ? 'item' : 'itens'}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsNewItemModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                        <PlusCircle className="h-4 w-4" />
                        <span>+ Novo Item (Fora do Estoque)</span>
                    </button>
                </div>

                {/* Busca de Produtos Existentes */}
                <div className="flex flex-col sm:flex-row gap-2.5" ref={productBoxRef}>
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                        {(
                            [
                                {id: 'ALL', label: 'Todos'},
                                {id: 'LIVING', label: 'Seres Vivos'},
                                {id: 'PRODUCT', label: 'Produtos'}
                            ] as const
                        ).map((opt) => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setProductTypeFilter(opt.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                    productTypeFilter === opt.id
                                        ? 'bg-white text-sky-700 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            value={productSearch}
                            onFocus={() => setShowProductDropdown(true)}
                            onChange={(e) => {
                                setProductSearch(e.target.value)
                                setShowProductDropdown(true)
                                setProductHighlightIdx(0)
                            }}
                            onKeyDown={handleProductKeyDown}
                            placeholder="Adicionar produto já cadastrado no catálogo (busca fluida)..."
                            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                        />

                        {showProductDropdown && (
                            <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-64 overflow-y-auto">
                                {filteredCatalogProducts.length === 0 ? (
                                    <div className="p-3 text-center space-y-2">
                                        <p className="text-xs text-slate-500">
                                            Nenhum produto encontrado no catálogo com "{productSearch}".
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowProductDropdown(false)
                                                setIsNewItemModalOpen(true)
                                            }}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                                        >
                                            <PlusCircle className="h-3.5 w-3.5" />
                                            <span>Adicionar "{productSearch}" como Item Novo no Pedido</span>
                                        </button>
                                    </div>
                                ) : (
                                    filteredCatalogProducts.map((p, idx) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => addExistingProductToPreOrder(p)}
                                            className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                                idx === productHighlightIdx
                                                    ? 'bg-sky-50 text-sky-950 font-semibold'
                                                    : 'text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                {p.type === 'LIVING' ? (
                                                    <Fish className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                                                ) : (
                                                    <Package className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                                )}
                                                <span className="truncate">{p.name}</span>
                                                <span className="text-[10px] text-slate-400 shrink-0">
                                                    ({getSubCategoryLabel(p.subCategory)})
                                                </span>
                                            </div>
                                            <div className="text-right shrink-0 font-mono text-[11px]">
                                                <span className="text-slate-500 mr-2">Est: {p.quantity}</span>
                                                <span className="font-bold text-emerald-700">
                                                    Venda: R$ {Number(p.salePrice || 0).toFixed(2)}
                                                </span>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Tabela Dinâmica de Itens */}
                {items.length === 0 ? (
                    <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
                        <p className="text-xs font-bold text-slate-700">
                            Nenhum item adicionado a este pedido ainda.
                        </p>
                        <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                            Busque itens já cadastrados acima ou clique em <strong>"+ Novo Item (Fora do Estoque)"</strong> para lançar novidades da cotação do fornecedor sem poluir seu estoque atual.
                        </p>
                    </div>
                ) : (
                    <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs text-slate-700">
                                <thead className="bg-slate-50 uppercase text-[10px] tracking-wider text-slate-500 border-b border-slate-200">
                                    <tr>
                                        <th className="py-2.5 px-3">Foto</th>
                                        <th className="py-2.5 px-3">Item / Subcategoria</th>
                                        <th className="py-2.5 px-2 text-center">Qtd.</th>
                                        <th className="py-2.5 px-2 text-right">Custo Base</th>
                                        <th className="py-2.5 px-2 text-right">Custo Efetivo</th>
                                        <th className="py-2.5 px-2 text-right">Margem %</th>
                                        <th className="py-2.5 px-2 text-right">Preço Venda</th>
                                        <th className="py-2.5 px-2 text-center w-10"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {items.map((row) => {
                                        const calc = liveCalculation.byRowKey.get(row.rowKey)
                                        const effectiveCost = calc?.effectiveUnitCost ?? parseNonNegative(row.baseUnitCost)
                                        const saleNum = parseNonNegative(row.salePrice)
                                        const isBelowCost = effectiveCost > 0 && saleNum < effectiveCost

                                        const previewImg =
                                            row.pendingImagePreview ||
                                            getAnimalImage({
                                                name: row.name,
                                                imageSlug: row.imageSlug,
                                                subCategory: row.subCategory,
                                                type: row.type
                                            })

                                        const hasCustomPhoto =
                                            Boolean(row.pendingImageFile) ||
                                            Boolean(row.imageSlug?.startsWith('/api/pre-orders/'))

                                        return (
                                            <tr key={row.rowKey} className="hover:bg-slate-50/70">
                                                {/* Thumbnail + Upload */}
                                                <td className="py-2.5 px-3">
                                                    <div className="flex items-center gap-1.5">
                                                        <div className="h-11 w-14 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                                                            {previewImg ? (
                                                                <img
                                                                    src={previewImg}
                                                                    alt={row.name}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <span className="text-[9px] text-slate-400">Sem foto</span>
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col gap-1">
                                                            <label
                                                                className="p-1 rounded-md bg-slate-100 hover:bg-sky-100 text-slate-600 hover:text-sky-700 cursor-pointer"
                                                                title="Enviar ou trocar foto do item"
                                                            >
                                                                <Upload className="h-3 w-3" />
                                                                <input
                                                                    type="file"
                                                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                                                    disabled={uploadingRowKey === row.rowKey}
                                                                    className="hidden"
                                                                    onChange={(e) =>
                                                                        handleRowImageUpload(row, e.target.files?.[0] || null)
                                                                    }
                                                                />
                                                            </label>
                                                            {hasCustomPhoto && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRowImageRemove(row)}
                                                                    className="p-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                                                    title="Remover foto personalizada"
                                                                >
                                                                    <ImageOff className="h-3 w-3" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Nome e Badges */}
                                                <td className="py-2.5 px-3 min-w-[200px]">
                                                    <p className="font-bold text-slate-900 leading-tight">{row.name}</p>
                                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                                            {getSubCategoryLabel(row.subCategory)}
                                                        </span>
                                                        {row.productId ? (
                                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">
                                                                No Catálogo
                                                            </span>
                                                        ) : (
                                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/80">
                                                                Item Novo
                                                            </span>
                                                        )}
                                                        {row.notes && (
                                                            <span className="text-[10px] text-slate-500 italic">
                                                                • {row.notes}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Quantidade */}
                                                <td className="py-2.5 px-2 text-center">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        value={row.quantity}
                                                        onChange={(e) => updateRow(row.rowKey, {quantity: e.target.value})}
                                                        className="w-16 px-2 py-1 text-center bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                                    />
                                                </td>

                                                {/* Custo Base */}
                                                <td className="py-2.5 px-2 text-right">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={row.baseUnitCost}
                                                        onChange={(e) => updateRow(row.rowKey, {baseUnitCost: e.target.value})}
                                                        className="w-24 px-2 py-1 text-right bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                                    />
                                                </td>

                                                {/* Custo Efetivo (Preview Rateio) */}
                                                <td className="py-2.5 px-2 text-right bg-sky-50/40">
                                                    <p className="font-mono font-bold text-sky-900">
                                                        {formatCurrency(effectiveCost)}
                                                    </p>
                                                    {calc && calc.extraPerUnit > 0 && (
                                                        <p className="text-[10px] font-mono text-amber-700">
                                                            +R$ {calc.extraPerUnit.toFixed(2)} ({calc.weightPct.toFixed(1)}%)
                                                        </p>
                                                    )}
                                                </td>

                                                {/* Margem % */}
                                                <td className="py-2.5 px-2 text-right">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.1"
                                                        value={row.profitMargin}
                                                        onChange={(e) => handleRowMarginChange(row.rowKey, e.target.value)}
                                                        placeholder={calc?.marginPct != null ? String(calc.marginPct) : '—'}
                                                        className="w-20 px-2 py-1 text-right bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-700 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                                    />
                                                    {calc?.marginPct != null && (
                                                        <p className={`text-[10px] font-mono ${calc.marginPct < 0 ? 'text-rose-600 font-bold' : 'text-emerald-700'}`}>
                                                            real: {calc.marginPct}%
                                                        </p>
                                                    )}
                                                </td>

                                                {/* Preço de Venda */}
                                                <td className="py-2.5 px-2 text-right">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={row.salePrice}
                                                        onChange={(e) => handleRowSalePriceChange(row.rowKey, e.target.value)}
                                                        className={`w-24 px-2 py-1 text-right border rounded-lg font-mono font-bold focus:bg-white focus:outline-hidden ${
                                                            isBelowCost
                                                                ? 'bg-rose-50 border-rose-300 text-rose-800'
                                                                : 'bg-emerald-50/50 border-emerald-300 text-emerald-900 focus:border-emerald-500'
                                                        }`}
                                                    />
                                                    {isBelowCost && (
                                                        <p className="text-[10px] text-rose-600 font-semibold flex items-center justify-end gap-0.5 mt-0.5">
                                                            <AlertTriangle className="h-2.5 w-2.5" />
                                                            Abaixo custo
                                                        </p>
                                                    )}
                                                </td>

                                                {/* Remover */}
                                                <td className="py-2.5 px-2 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setItems((prev) => prev.filter((x) => x.rowKey !== row.rowKey))
                                                        }
                                                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                        title="Remover item do pedido"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <p className="text-[11px] text-slate-500">
                        Este pedido ficará visível no <strong>Catálogo de Pré-pedidos</strong> e no <strong>Portal do Cliente</strong>, sem alterar seu estoque real até você confirmar a chegada.
                    </p>
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={handleSavePreOrder}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                        <Save className="h-4 w-4" />
                        <span>
                            {submitting
                                ? 'Salvando...'
                                : editingPreOrder
                                ? 'Salvar Alterações do Pedido'
                                : 'Salvar Pedido (Pré-Remessa)'}
                        </span>
                    </button>
                </div>
            </div>

            {/* Modais Auxiliares */}
            <SupplierFormModal
                isOpen={isSupplierModalOpen}
                onClose={() => setIsSupplierModalOpen(false)}
                onSaved={(created) => {
                    onSupplierCreated(created)
                    handleSelectSupplier(created)
                }}
            />

            <NewPreOrderItemModal
                isOpen={isNewItemModalOpen}
                initialName={productSearch.trim()}
                onClose={() => setIsNewItemModalOpen(false)}
                onAdd={addNewIsolatedItem}
            />
        </div>
    )
}

export default NewPreOrderForm
