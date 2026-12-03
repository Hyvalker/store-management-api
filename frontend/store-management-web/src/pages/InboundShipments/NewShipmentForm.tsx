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
    Truck,
    Calculator,
    Save,
    CheckCircle2,
    AlertTriangle,
    AlertCircle,
    X,
    ArrowRight
} from 'lucide-react'
import {
    createInboundShipment,
    updateInboundShipment,
    completeInboundShipment
} from '../../services/inboundShipmentService'
import type {Product} from '../../types/product'
import type {Supplier} from '../../types/supplier'
import type {InboundShipment, CreateInboundShipmentRequest} from '../../types/inboundShipment'
import {matchesSearch} from '../../utils/searchUtils'
import {getSubCategoryLabel} from '../../utils/animalImages'
import {useToast} from '../../contexts/ToastContext'
import SupplierFormModal from '../Suppliers/SupplierFormModal'
import QuickCreateProductModal from './QuickCreateProductModal'

interface DraftShipmentItem {
    rowKey: string
    product: Product
    quantity: string
    baseUnitCost: string
    suggestedSalePrice: string
}

interface NewShipmentFormProps {
    suppliers: Supplier[]
    products: Product[]
    editingShipment?: InboundShipment | null
    onSupplierCreated: (supplier: Supplier) => void
    onProductCreated: (product: Product) => void
    onCancelEdit?: () => void
    onSuccess: (shipment: InboundShipment, wasCompleted: boolean) => void
}

function getTodayIso(): string {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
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

export function NewShipmentForm({
    suppliers,
    products,
    editingShipment,
    onSupplierCreated,
    onProductCreated,
    onCancelEdit,
    onSuccess
}: NewShipmentFormProps) {
    const {toast} = useToast()

    // Cabeçalho da Remessa
    const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
    const [supplierSearch, setSupplierSearch] = useState('')
    const [showSupplierDropdown, setShowSupplierDropdown] = useState(false)
    const [supplierHighlightIdx, setSupplierHighlightIdx] = useState(0)
    const supplierBoxRef = useRef<HTMLDivElement>(null)

    const [shipmentDate, setShipmentDate] = useState(getTodayIso())
    const [freightCost, setFreightCost] = useState('0')
    const [otherCosts, setOtherCosts] = useState('0')
    const [notes, setNotes] = useState('')

    // Itens da Remessa
    const [items, setItems] = useState<DraftShipmentItem[]>([])

    // Busca de Produtos (Autocomplete + Filtro Tipo)
    const [productSearch, setProductSearch] = useState('')
    const [productTypeFilter, setProductTypeFilter] = useState<'ALL' | 'LIVING' | 'PRODUCT'>('ALL')
    const [showProductDropdown, setShowProductDropdown] = useState(false)
    const [productHighlightIdx, setProductHighlightIdx] = useState(0)
    const productBoxRef = useRef<HTMLDivElement>(null)

    // Modais inline
    const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false)
    const [isQuickProductModalOpen, setIsQuickProductModalOpen] = useState(false)

    // Estado de submissão
    const [submittingAction, setSubmittingAction] = useState<'pending' | 'complete' | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    // Carrega dados quando entrar em modo de edição de uma remessa pendente
    useEffect(() => {
        if (editingShipment) {
            const matchedSupplier = suppliers.find((s) => s.id === editingShipment.supplierId) || {
                id: editingShipment.supplierId,
                name: editingShipment.supplierName,
                document: editingShipment.supplierDocument,
                phone: null,
                email: null,
                notes: null,
                active: true,
                createdAt: editingShipment.createdAt,
                updatedAt: null
            }
            setSelectedSupplier(matchedSupplier)
            setSupplierSearch(matchedSupplier.name)
            setShipmentDate(editingShipment.shipmentDate || getTodayIso())
            setFreightCost(String(editingShipment.freightCost ?? 0))
            setOtherCosts(String(editingShipment.otherCosts ?? 0))
            setNotes(editingShipment.notes || '')

            const mappedItems: DraftShipmentItem[] = editingShipment.items.map((it, idx) => {
                const catalogProduct = products.find((p) => p.id === it.productId) || {
                    id: it.productId,
                    name: it.productName,
                    type: it.productType,
                    subCategory: it.productSubCategory,
                    quantity: it.productCurrentStock,
                    costPrice: it.productCurrentCostPrice,
                    salePrice: it.productCurrentSalePrice,
                    profitMargin: null,
                    barcode: null,
                    active: true
                }
                return {
                    rowKey: `${it.productId}-${idx}-${Date.now()}`,
                    product: catalogProduct,
                    quantity: String(it.quantity),
                    baseUnitCost: String(it.baseUnitCost),
                    suggestedSalePrice: it.suggestedSalePrice != null ? String(it.suggestedSalePrice) : ''
                }
            })
            setItems(mappedItems)
            setFormError(null)
        } else {
            setSelectedSupplier(null)
            setSupplierSearch('')
            setShipmentDate(getTodayIso())
            setFreightCost('0')
            setOtherCosts('0')
            setNotes('')
            setItems([])
            setFormError(null)
        }
    }, [editingShipment, suppliers, products])

    // Fecha dropdowns ao clicar fora
    useEffect(() => {
        function handleClickOutside(evt: MouseEvent) {
            if (supplierBoxRef.current && !supplierBoxRef.current.contains(evt.target as Node)) {
                setShowSupplierDropdown(false)
            }
            if (productBoxRef.current && !productBoxRef.current.contains(evt.target as Node)) {
                setShowProductDropdown(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const activeSuppliers = useMemo(() => suppliers.filter((s) => s.active), [suppliers])

    const matchingSuppliers = useMemo(() => {
        if (!supplierSearch.trim()) return activeSuppliers.slice(0, 10)
        return activeSuppliers
            .filter((s) => matchesSearch(s.name, supplierSearch, s.document))
            .slice(0, 10)
    }, [activeSuppliers, supplierSearch])

    const matchingProducts = useMemo(() => {
        const filteredByType = products.filter((p) => {
            if (!p.active) return false
            if (productTypeFilter !== 'ALL' && p.type !== productTypeFilter) return false
            return true
        })

        if (!productSearch.trim()) return filteredByType.slice(0, 10)
        return filteredByType
            .filter((p) => matchesSearch(p.name, productSearch, p.barcode))
            .slice(0, 12)
    }, [products, productSearch, productTypeFilter])

    // =========================================================================
    // CÁLCULO DE RATEIO PRÓ-RATA EM TEMPO REAL (PREVIEW ESPELHADO NO BACKEND)
    // =========================================================================
    const allocationPreview = useMemo(() => {
        const freight = parseNonNegative(freightCost)
        const extras = parseNonNegative(otherCosts)
        const extraCostsTotal = freight + extras

        const parsedRows = items.map((item) => {
            const qty = Math.max(0, Math.floor(Number(item.quantity) || 0))
            const baseCost = parseNonNegative(item.baseUnitCost)
            const baseLineTotal = baseCost * qty
            return {
                item,
                qty,
                baseCost,
                baseLineTotal
            }
        })

        const productsTotal = parsedRows.reduce((acc, r) => acc + r.baseLineTotal, 0)
        const totalUnits = parsedRows.reduce((acc, r) => acc + r.qty, 0)

        const rows = parsedRows.map(({item, qty, baseCost, baseLineTotal}) => {
            let weight = 0
            if (extraCostsTotal > 0 && qty > 0) {
                if (productsTotal > 0) {
                    weight = baseLineTotal / productsTotal
                } else if (totalUnits > 0) {
                    weight = qty / totalUnits
                }
            }

            const itemExtraCost = extraCostsTotal * weight
            const extraPerUnit = qty > 0 ? itemExtraCost / qty : 0
            const effectiveUnitCost = Number((baseCost + extraPerUnit).toFixed(2))
            const effectiveLineTotal = effectiveUnitCost * qty

            // Preview do Novo CMP (Custo Médio Ponderado)
            const currentStock = Math.max(0, Number(item.product.quantity || 0))
            const currentCost = Number(item.product.costPrice || 0)
            const newTotalStock = currentStock + qty
            const projectedCmp =
                newTotalStock > 0
                    ? Number(
                          (((currentStock * currentCost) + (qty * effectiveUnitCost)) / newTotalStock).toFixed(2)
                      )
                    : effectiveUnitCost

            const suggestedPrice =
                item.suggestedSalePrice.trim() !== '' && !isNaN(Number(item.suggestedSalePrice))
                    ? Number(item.suggestedSalePrice)
                    : null

            const targetSalePrice = suggestedPrice ?? Number(item.product.salePrice || 0)
            const projectedMargin =
                projectedCmp > 0 && targetSalePrice > 0
                    ? ((targetSalePrice - projectedCmp) / projectedCmp) * 100
                    : null

            return {
                item,
                qty,
                baseCost,
                weightPercent: weight * 100,
                extraPerUnit,
                effectiveUnitCost,
                effectiveLineTotal,
                currentStock,
                newTotalStock,
                projectedCmp,
                suggestedPrice,
                projectedMargin,
                belowEffectiveCost: targetSalePrice > 0 && targetSalePrice < effectiveUnitCost
            }
        })

        const totalAmount = productsTotal + extraCostsTotal
        const extraPercentOverProducts = productsTotal > 0 ? (extraCostsTotal / productsTotal) * 100 : 0

        return {
            freight,
            extras,
            extraCostsTotal,
            productsTotal,
            totalAmount,
            totalUnits,
            extraPercentOverProducts,
            rows
        }
    }, [items, freightCost, otherCosts])

    function handleSelectSupplier(supplier: Supplier) {
        setSelectedSupplier(supplier)
        setSupplierSearch(supplier.name)
        setShowSupplierDropdown(false)
        setFormError(null)
    }

    function handleSupplierKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (!showSupplierDropdown || matchingSuppliers.length === 0) return
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setSupplierHighlightIdx((prev) => (prev + 1) % matchingSuppliers.length)
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSupplierHighlightIdx((prev) => (prev - 1 + matchingSuppliers.length) % matchingSuppliers.length)
        } else if (e.key === 'Enter' && matchingSuppliers[supplierHighlightIdx]) {
            e.preventDefault()
            handleSelectSupplier(matchingSuppliers[supplierHighlightIdx])
        } else if (e.key === 'Escape') {
            setShowSupplierDropdown(false)
        }
    }

    function addProductToTable(product: Product) {
        setItems((prev) => {
            const existingIdx = prev.findIndex((row) => row.product.id === product.id)
            if (existingIdx >= 0) {
                const updated = [...prev]
                const currentQty = Math.max(1, Math.floor(Number(updated[existingIdx].quantity) || 0))
                updated[existingIdx] = {
                    ...updated[existingIdx],
                    quantity: String(currentQty + 1)
                }
                toast.info(`Quantidade de "${product.name}" incrementada para ${currentQty + 1}.`, 'Item na Remessa')
                return updated
            }
            return [
                ...prev,
                {
                    rowKey: `${product.id}-${Date.now()}-${Math.random()}`,
                    product,
                    quantity: '1',
                    baseUnitCost: product.costPrice != null ? String(product.costPrice) : '0',
                    suggestedSalePrice: ''
                }
            ]
        })
        setProductSearch('')
        setShowProductDropdown(false)
        setProductHighlightIdx(0)
        setFormError(null)
    }

    function handleProductKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (!showProductDropdown || matchingProducts.length === 0) return
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setProductHighlightIdx((prev) => (prev + 1) % matchingProducts.length)
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setProductHighlightIdx((prev) => (prev - 1 + matchingProducts.length) % matchingProducts.length)
        } else if (e.key === 'Enter' && matchingProducts[productHighlightIdx]) {
            e.preventDefault()
            addProductToTable(matchingProducts[productHighlightIdx])
        } else if (e.key === 'Escape') {
            setShowProductDropdown(false)
        }
    }

    function updateItemField(
        rowKey: string,
        field: 'quantity' | 'baseUnitCost' | 'suggestedSalePrice',
        value: string
    ) {
        setItems((prev) =>
            prev.map((row) => (row.rowKey === rowKey ? {...row, [field]: value} : row))
        )
    }

    function removeItemRow(rowKey: string) {
        setItems((prev) => prev.filter((row) => row.rowKey !== rowKey))
    }

    function buildRequestPayload(): CreateInboundShipmentRequest | null {
        if (!selectedSupplier) {
            setFormError('Selecione um fornecedor para a remessa.')
            return null
        }
        if (items.length === 0) {
            setFormError('Adicione pelo menos um produto à remessa.')
            return null
        }

        const payloadItems = []
        for (const row of items) {
            const qty = Math.floor(Number(row.quantity))
            if (!qty || qty < 1) {
                setFormError(`Informe uma quantidade válida (>= 1) para "${row.product.name}".`)
                return null
            }
            const baseCost = Number(row.baseUnitCost)
            if (row.baseUnitCost === '' || isNaN(baseCost) || baseCost < 0) {
                setFormError(`Informe um Custo Base válido (>= 0) para "${row.product.name}".`)
                return null
            }
            let suggestedSalePrice: number | null = null
            if (row.suggestedSalePrice.trim() !== '') {
                const parsedSale = Number(row.suggestedSalePrice)
                if (isNaN(parsedSale) || parsedSale < 0) {
                    setFormError(`Novo Preço de Venda inválido para "${row.product.name}".`)
                    return null
                }
                suggestedSalePrice = parsedSale
            }

            payloadItems.push({
                productId: row.product.id,
                quantity: qty,
                baseUnitCost: baseCost,
                suggestedSalePrice
            })
        }

        return {
            supplierId: selectedSupplier.id,
            shipmentDate: shipmentDate || getTodayIso(),
            freightCost: parseNonNegative(freightCost),
            otherCosts: parseNonNegative(otherCosts),
            notes: notes.trim() || null,
            items: payloadItems
        }
    }

    async function handleSave(completeImmediately: boolean) {
        setFormError(null)
        const payload = buildRequestPayload()
        if (!payload) return

        if (completeImmediately) {
            const confirmMsg =
                `Deseja salvar e CONCLUIR esta remessa agora?\n\n` +
                `• Fornecedor: ${selectedSupplier?.name}\n` +
                `• Total de Itens: ${items.length} (${allocationPreview.totalUnits} unidades)\n` +
                `• Valor Total da Remessa: ${formatCurrency(allocationPreview.totalAmount)}\n\n` +
                `Ao concluir, o estoque será somado, o Custo Médio Ponderado (CMP) será recalculado e os novos preços de venda preenchidos serão aplicados no catálogo.`
            if (!window.confirm(confirmMsg)) return
        }

        setSubmittingAction(completeImmediately ? 'complete' : 'pending')

        try {
            let savedShipment = editingShipment
                ? await updateInboundShipment(editingShipment.id, payload)
                : await createInboundShipment(payload)

            if (completeImmediately) {
                savedShipment = await completeInboundShipment(savedShipment.id)
                toast.success(
                    `Remessa #${savedShipment.id} concluída! Estoque, CMP e preços de venda atualizados com sucesso.`,
                    'Remessa Efetivada'
                )
            } else {
                toast.success(
                    editingShipment
                        ? `Remessa #${savedShipment.id} atualizada como Pendente.`
                        : `Remessa #${savedShipment.id} salva como Pendente!`,
                    'Remessa Salva'
                )
            }

            if (!editingShipment) {
                setSelectedSupplier(null)
                setSupplierSearch('')
                setShipmentDate(getTodayIso())
                setFreightCost('0')
                setOtherCosts('0')
                setNotes('')
                setItems([])
            }

            onSuccess(savedShipment, completeImmediately)
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const msg = data?.message || data?.error || 'Não foi possível processar a remessa.'
            setFormError(msg)
            toast.error(msg, 'Erro na Remessa')
        } finally {
            setSubmittingAction(null)
        }
    }

    return (
        <div className="space-y-6">
            {/* Banner de Edição */}
            {editingShipment && (
                <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                    <div className="flex items-center gap-3 text-xs">
                        <Truck className="h-5 w-5 text-amber-600 shrink-0" />
                        <div>
                            <p className="font-bold text-sm">Editando Remessa Pendente #{editingShipment.id}</p>
                            <p className="text-amber-700">
                                Ajuste itens, custos de frete/extras ou novos preços de venda antes de concluir no estoque.
                            </p>
                        </div>
                    </div>
                    {onCancelEdit && (
                        <button
                            type="button"
                            onClick={onCancelEdit}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" />
                            <span>Cancelar Edição</span>
                        </button>
                    )}
                </div>
            )}

            {/* BLOCO 1: CABEÇALHO DA REMESSA (FORNECEDOR + CUSTOS) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                            <Truck className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-slate-900">
                                1. Cabeçalho da Remessa & Custos de Rateio
                            </h2>
                            <p className="text-xs text-slate-500">
                                Selecione o fornecedor e informe o frete e custos extras (caixas de isopor, oxigênio, taxas).
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* Autocomplete de Fornecedor */}
                    <div className="md:col-span-5 relative" ref={supplierBoxRef}>
                        <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="shipment-supplier" className="block text-xs font-semibold text-slate-700">
                                Fornecedor <span className="text-rose-500">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={() => setIsSupplierModalOpen(true)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
                            >
                                <Plus className="h-3 w-3" />
                                <span>Novo Fornecedor</span>
                            </button>
                        </div>

                        <div className="relative">
                            <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                id="shipment-supplier"
                                type="text"
                                value={supplierSearch}
                                onChange={(e) => {
                                    setSupplierSearch(e.target.value)
                                    setShowSupplierDropdown(true)
                                    setSupplierHighlightIdx(0)
                                    if (selectedSupplier && e.target.value !== selectedSupplier.name) {
                                        setSelectedSupplier(null)
                                    }
                                }}
                                onFocus={() => setShowSupplierDropdown(true)}
                                onKeyDown={handleSupplierKeyDown}
                                placeholder="Digite para buscar fornecedor por nome ou CNPJ..."
                                autoComplete="off"
                                className={`w-full pl-10 pr-8 py-2.5 rounded-xl text-sm border transition-all font-medium ${
                                    selectedSupplier
                                        ? 'bg-emerald-50/40 border-emerald-400 text-slate-900'
                                        : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-sky-500'
                                }`}
                            />
                            {supplierSearch && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedSupplier(null)
                                        setSupplierSearch('')
                                        setShowSupplierDropdown(true)
                                    }}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                                    title="Limpar fornecedor"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        {showSupplierDropdown && (
                            <div className="absolute z-40 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
                                {matchingSuppliers.length === 0 ? (
                                    <div className="p-3 text-center space-y-2">
                                        <p className="text-xs text-slate-400">Nenhum fornecedor encontrado.</p>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowSupplierDropdown(false)
                                                setIsSupplierModalOpen(true)
                                            }}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold hover:bg-sky-100 cursor-pointer"
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                            <span>Cadastrar Novo Fornecedor</span>
                                        </button>
                                    </div>
                                ) : (
                                    matchingSuppliers.map((sup, idx) => (
                                        <button
                                            key={sup.id}
                                            type="button"
                                            onMouseEnter={() => setSupplierHighlightIdx(idx)}
                                            onClick={() => handleSelectSupplier(sup)}
                                            className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                                                idx === supplierHighlightIdx
                                                    ? 'bg-sky-50 text-sky-950 font-semibold'
                                                    : 'hover:bg-slate-50 text-slate-700'
                                            }`}
                                        >
                                            <div>
                                                <p className="font-bold text-slate-900">{sup.name}</p>
                                                {sup.document && (
                                                    <p className="text-[11px] font-mono text-slate-500">{sup.document}</p>
                                                )}
                                            </div>
                                            {sup.phone && (
                                                <span className="text-[11px] text-slate-400">{sup.phone}</span>
                                            )}
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    {/* Data da Remessa */}
                    <div className="md:col-span-3">
                        <label htmlFor="shipment-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Data da Remessa <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="shipment-date"
                            type="date"
                            value={shipmentDate}
                            onChange={(e) => setShipmentDate(e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 font-medium"
                        />
                    </div>

                    {/* Frete */}
                    <div className="md:col-span-2">
                        <label htmlFor="shipment-freight" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Frete (R$)
                        </label>
                        <input
                            id="shipment-freight"
                            type="number"
                            min="0"
                            step="0.01"
                            value={freightCost}
                            onChange={(e) => setFreightCost(e.target.value)}
                            placeholder="0,00"
                            className="w-full px-3.5 py-2.5 bg-amber-50/40 border border-amber-300/80 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:border-amber-500"
                        />
                    </div>

                    {/* Outros Custos */}
                    <div className="md:col-span-2">
                        <label htmlFor="shipment-other" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Extras (Isopor / Taxas)
                        </label>
                        <input
                            id="shipment-other"
                            type="number"
                            min="0"
                            step="0.01"
                            value={otherCosts}
                            onChange={(e) => setOtherCosts(e.target.value)}
                            placeholder="0,00"
                            className="w-full px-3.5 py-2.5 bg-amber-50/40 border border-amber-300/80 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:border-amber-500"
                        />
                    </div>
                </div>

                {/* Observações */}
                <div>
                    <label htmlFor="shipment-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Observações da Remessa (Opcional)
                    </label>
                    <input
                        id="shipment-notes"
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Ex: NF-e 45921, envio aéreo LATAM Cargo - 3 caixas de isopor..."
                        className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500"
                    />
                </div>
            </div>

            {/* RESUMO FINANCEIRO EM TEMPO REAL */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        Total dos Produtos
                    </p>
                    <p className="text-xl font-extrabold text-slate-900 font-mono mt-1">
                        {formatCurrency(allocationPreview.productsTotal)}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                        {items.length} {items.length === 1 ? 'item' : 'itens'} • {allocationPreview.totalUnits} un.
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-xs">
                    <p className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
                        Custos Extras (Rateio)
                    </p>
                    <p className="text-xl font-extrabold text-amber-800 font-mono mt-1">
                        {formatCurrency(allocationPreview.extraCostsTotal)}
                    </p>
                    <p className="text-[11px] text-amber-600 font-medium mt-0.5">
                        {allocationPreview.productsTotal > 0
                            ? `+${allocationPreview.extraPercentOverProducts.toFixed(1)}% sobre o custo base`
                            : 'Frete + Isopor/Taxas'}
                    </p>
                </div>

                <div className="bg-sky-50/70 rounded-2xl border border-sky-200 p-4 shadow-xs">
                    <p className="text-[11px] font-bold text-sky-700 uppercase tracking-wider">
                        Valor Total da Remessa
                    </p>
                    <p className="text-xl font-extrabold text-sky-950 font-mono mt-1">
                        {formatCurrency(allocationPreview.totalAmount)}
                    </p>
                    <p className="text-[11px] text-sky-700 mt-0.5">
                        Produtos + Frete + Extras
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                        <Calculator className="h-4 w-4 text-sky-600 shrink-0" />
                        <span>Rateio Pró-Rata Ativo</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        Custos extras são distribuídos proporcionalmente ao valor de cada item em tempo real.
                    </p>
                </div>
            </div>

            {/* BLOCO 2: SELEÇÃO E TABELA DINÂMICA DE ITENS */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                        <h2 className="text-base font-bold text-slate-900">
                            2. Itens da Remessa & Precificação
                        </h2>
                        <p className="text-xs text-slate-500">
                            Busque itens existentes no catálogo ou crie um produto rapidamente no modal sem sair da remessa.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsQuickProductModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-colors cursor-pointer self-start lg:self-auto"
                    >
                        <PlusCircle className="h-4 w-4" />
                        <span>Criar Novo Produto Rápido</span>
                    </button>
                </div>

                {/* Barra de Busca de Produto (Autocomplete + LIVING/PRODUCT Filter) */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                    {/* Filtro Tipo (LIVING vs PRODUCT) */}
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                        <button
                            type="button"
                            onClick={() => setProductTypeFilter('ALL')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                productTypeFilter === 'ALL'
                                    ? 'bg-white text-sky-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Todos
                        </button>
                        <button
                            type="button"
                            onClick={() => setProductTypeFilter('LIVING')}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                productTypeFilter === 'LIVING'
                                    ? 'bg-white text-sky-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Fish className="h-3.5 w-3.5 text-sky-600" />
                            <span>Seres Vivos</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setProductTypeFilter('PRODUCT')}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                productTypeFilter === 'PRODUCT'
                                    ? 'bg-white text-sky-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Package className="h-3.5 w-3.5 text-slate-500" />
                            <span>Produtos</span>
                        </button>
                    </div>

                    {/* Autocomplete */}
                    <div className="relative flex-1" ref={productBoxRef}>
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            value={productSearch}
                            onChange={(e) => {
                                setProductSearch(e.target.value)
                                setShowProductDropdown(true)
                                setProductHighlightIdx(0)
                            }}
                            onFocus={() => setShowProductDropdown(true)}
                            onKeyDown={handleProductKeyDown}
                            placeholder="Adicionar item do catálogo por nome ou código de barras (Enter para incluir)..."
                            autoComplete="off"
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all"
                        />

                        {showProductDropdown && (
                            <div className="absolute z-40 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-72 overflow-y-auto divide-y divide-slate-100">
                                {matchingProducts.length === 0 ? (
                                    <div className="p-4 text-center space-y-2">
                                        <p className="text-xs text-slate-400">
                                            Nenhum produto encontrado para "{productSearch}".
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowProductDropdown(false)
                                                setIsQuickProductModalOpen(true)
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                                        >
                                            <PlusCircle className="h-3.5 w-3.5" />
                                            <span>Criar "{productSearch || 'Novo Produto'}" no Catálogo</span>
                                        </button>
                                    </div>
                                ) : (
                                    matchingProducts.map((p, idx) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onMouseEnter={() => setProductHighlightIdx(idx)}
                                            onClick={() => addProductToTable(p)}
                                            className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between text-xs cursor-pointer transition-colors ${
                                                idx === productHighlightIdx
                                                    ? 'bg-sky-50 text-sky-950 border-l-4 border-sky-600'
                                                    : 'hover:bg-slate-50 text-slate-700'
                                            }`}
                                        >
                                            <div>
                                                <p className="font-bold text-slate-900">{p.name}</p>
                                                <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded font-semibold text-[10px] ${
                                                            p.type === 'LIVING'
                                                                ? 'bg-blue-50 text-blue-700'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {p.type === 'LIVING' ? 'Ser-vivo' : 'Produto'}
                                                    </span>
                                                    {p.subCategory && (
                                                        <span>• {getSubCategoryLabel(p.subCategory)}</span>
                                                    )}
                                                    <span>• Estoque atual: <strong>{p.quantity} un.</strong></span>
                                                </div>
                                            </div>
                                            <div className="text-right font-mono shrink-0 ml-3">
                                                <p className="text-[11px] text-slate-500">
                                                    Custo: {formatCurrency(p.costPrice)}
                                                </p>
                                                <p className="font-bold text-slate-900">
                                                    Venda: {formatCurrency(p.salePrice)}
                                                </p>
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
                    <div className="py-12 px-4 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 space-y-2">
                        <Package className="h-8 w-8 text-slate-300 mx-auto" />
                        <p className="text-sm font-bold text-slate-600">Nenhum item adicionado à remessa</p>
                        <p className="text-xs text-slate-400 max-w-md mx-auto">
                            Pesquise produtos acima para adicioná-los à tabela e visualizar o rateio proporcional do frete e custos extras em tempo real.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                        <table className="w-full text-left text-xs text-slate-600">
                            <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                                <tr>
                                    <th className="py-3 px-3 font-semibold min-w-[220px]">Produto / Ser-vivo</th>
                                    <th className="py-3 px-2 font-semibold text-center w-24">Qtd.</th>
                                    <th className="py-3 px-2 font-semibold text-right w-32">Custo Base (R$)</th>
                                    <th className="py-3 px-3 font-semibold text-right min-w-[165px]">Custo Efetivo (Preview)</th>
                                    <th className="py-3 px-3 font-semibold text-right min-w-[115px]">Venda Atual</th>
                                    <th className="py-3 px-2 font-semibold text-right min-w-[155px]">Novo Preço Venda</th>
                                    <th className="py-3 px-3 font-semibold text-right min-w-[110px]">Subtotal</th>
                                    <th className="py-3 px-2 font-semibold text-center w-12"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {allocationPreview.rows.map((row) => (
                                    <tr key={row.item.rowKey} className="hover:bg-slate-50/60 transition-colors">
                                        {/* Produto */}
                                        <td className="py-3 px-3">
                                            <p className="font-bold text-slate-900 leading-snug">
                                                {row.item.product.name}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                                                <span
                                                    className={`px-1.5 py-0.5 rounded font-semibold ${
                                                        row.item.product.type === 'LIVING'
                                                            ? 'bg-blue-50 text-blue-700'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {row.item.product.type === 'LIVING' ? 'Ser-vivo' : 'Produto'}
                                                </span>
                                                <span className="text-slate-500 inline-flex items-center gap-1">
                                                    Est: <strong>{row.currentStock}</strong>
                                                    <ArrowRight className="h-2.5 w-2.5 text-emerald-600" />
                                                    <strong className="text-emerald-700">{row.newTotalStock} un.</strong>
                                                </span>
                                            </div>
                                        </td>

                                        {/* Quantidade */}
                                        <td className="py-3 px-2 text-center">
                                            <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={row.item.quantity}
                                                onChange={(e) =>
                                                    updateItemField(row.item.rowKey, 'quantity', e.target.value)
                                                }
                                                className="w-20 px-2 py-1.5 text-center bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                                            />
                                        </td>

                                        {/* Custo Base */}
                                        <td className="py-3 px-2 text-right">
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={row.item.baseUnitCost}
                                                onChange={(e) =>
                                                    updateItemField(row.item.rowKey, 'baseUnitCost', e.target.value)
                                                }
                                                placeholder="0,00"
                                                className="w-28 px-2.5 py-1.5 text-right font-mono bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                                            />
                                        </td>

                                        {/* Custo Efetivo (Tempo Real) */}
                                        <td className="py-3 px-3 text-right bg-sky-50/40">
                                            <p className="font-mono font-extrabold text-sm text-sky-900">
                                                {formatCurrency(row.effectiveUnitCost)}
                                            </p>
                                            {allocationPreview.extraCostsTotal > 0 ? (
                                                <p className="text-[10px] font-medium text-amber-700">
                                                    +{formatCurrency(row.extraPerUnit)}/un ({row.weightPercent.toFixed(1)}%)
                                                </p>
                                            ) : (
                                                <p className="text-[10px] text-slate-400">Sem extras</p>
                                            )}
                                            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                                                Novo CMP: <span className="font-mono text-slate-700">{formatCurrency(row.projectedCmp)}</span>
                                            </p>
                                        </td>

                                        {/* Preço de Venda Atual */}
                                        <td className="py-3 px-3 text-right">
                                            <p className="font-mono font-bold text-slate-700">
                                                {formatCurrency(row.item.product.salePrice)}
                                            </p>
                                            {row.belowEffectiveCost && (
                                                <span
                                                    className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200"
                                                    title="O custo efetivo desta remessa superou o preço de venda!"
                                                >
                                                    <AlertTriangle className="h-2.5 w-2.5" />
                                                    Abaixo custo!
                                                </span>
                                            )}
                                        </td>

                                        {/* Novo Preço de Venda (Opcional) */}
                                        <td className="py-3 px-2 text-right">
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={row.item.suggestedSalePrice}
                                                onChange={(e) =>
                                                    updateItemField(row.item.rowKey, 'suggestedSalePrice', e.target.value)
                                                }
                                                placeholder="Manter atual"
                                                className={`w-32 px-2.5 py-1.5 text-right font-mono rounded-lg text-xs font-bold transition-all ${
                                                    row.item.suggestedSalePrice.trim() !== ''
                                                        ? 'bg-emerald-50/70 border-2 border-emerald-500 text-emerald-950'
                                                        : 'bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:border-sky-500'
                                                }`}
                                            />
                                            {row.projectedMargin !== null && (
                                                <p
                                                    className={`text-[10px] font-semibold mt-0.5 ${
                                                        row.projectedMargin < 0
                                                            ? 'text-rose-600'
                                                            : row.projectedMargin < 30
                                                            ? 'text-amber-600'
                                                            : 'text-emerald-700'
                                                    }`}
                                                >
                                                    Margem s/ CMP: {row.projectedMargin.toFixed(1)}%
                                                </p>
                                            )}
                                        </td>

                                        {/* Subtotal */}
                                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                                            {formatCurrency(row.effectiveLineTotal)}
                                        </td>

                                        {/* Remover */}
                                        <td className="py-3 px-2 text-center">
                                            <button
                                                type="button"
                                                onClick={() => removeItemRow(row.item.rowKey)}
                                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                title="Remover item da remessa"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {formError && (
                    <div className="flex items-center gap-2 p-3.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{formError}</span>
                    </div>
                )}

                {/* Botões de Ação */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <p className="text-[11px] text-slate-500">
                        Salve como <strong>Pendente</strong> para conferir caixas depois, ou clique em{' '}
                        <strong>Salvar e Concluir</strong> para atualizar estoque e CMP imediatamente.
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2.5">
                        <button
                            type="button"
                            disabled={submittingAction !== null || items.length === 0}
                            onClick={() => handleSave(false)}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                        >
                            <Save className="h-4 w-4 text-slate-600" />
                            <span>
                                {submittingAction === 'pending'
                                    ? 'Salvando...'
                                    : editingShipment
                                    ? 'Salvar Alterações (Pendente)'
                                    : 'Salvar como Pendente'}
                            </span>
                        </button>

                        <button
                            type="button"
                            disabled={submittingAction !== null || items.length === 0}
                            onClick={() => handleSave(true)}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                {submittingAction === 'complete'
                                    ? 'Efetivando Estoque...'
                                    : 'Salvar e Concluir Remessa'}
                            </span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Modal de Novo Fornecedor Inline */}
            <SupplierFormModal
                isOpen={isSupplierModalOpen}
                onClose={() => setIsSupplierModalOpen(false)}
                onSaved={(created) => {
                    onSupplierCreated(created)
                    handleSelectSupplier(created)
                }}
            />

            {/* Modal de Criação Rápida de Produto */}
            <QuickCreateProductModal
                isOpen={isQuickProductModalOpen}
                initialName={productSearch.trim()}
                onClose={() => setIsQuickProductModalOpen(false)}
                onCreated={(created) => {
                    onProductCreated(created)
                    addProductToTable(created)
                }}
            />
        </div>
    )
}

export default NewShipmentForm
