import {useCallback, useEffect, useMemo, useState} from 'react'
import {Link, useNavigate} from 'react-router-dom'
import {
    ClipboardList,
    PlusCircle,
    Search,
    RefreshCw,
    Edit2,
    CheckCircle2,
    Clock,
    XCircle,
    Trash2,
    Share2,
    Truck,
    Building2,
    Calendar,
    ArrowRight
} from 'lucide-react'
import {
    getPreOrders,
    cancelPreOrder,
    deletePreOrder
} from '../../services/preOrderService'
import {getSuppliers} from '../../services/supplierService'
import {getProducts} from '../../services/productService'
import type {PreOrder, PreOrderStatus} from '../../types/preOrder'
import type {Supplier} from '../../types/supplier'
import type {Product} from '../../types/product'
import {matchesSearch} from '../../utils/searchUtils'
import {useToast} from '../../contexts/ToastContext'
import NewPreOrderForm from './NewPreOrderForm'
import ConvertPreOrderModal from './ConvertPreOrderModal'

function formatCurrency(value: number | null | undefined): string {
    return `R$ ${Number(value || 0).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`
}

function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return '—'
    const [year, month, day] = dateStr.split('T')[0].split('-')
    if (!year || !month || !day) return dateStr
    return `${day}/${month}/${year}`
}

function PreOrders() {
    const {toast} = useToast()
    const navigate = useNavigate()

    const [activeTab, setActiveTab] = useState<'list' | 'form'>('list')
    const [preOrders, setPreOrders] = useState<PreOrder[]>([])
    const [suppliers, setSuppliers] = useState<Supplier[]>([])
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)

    const [editingPreOrder, setEditingPreOrder] = useState<PreOrder | null>(null)
    const [convertingPreOrder, setConvertingPreOrder] = useState<PreOrder | null>(null)

    const [statusFilter, setStatusFilter] = useState<'ALL' | PreOrderStatus>('ALL')
    const [searchTerm, setSearchTerm] = useState('')

    const loadAllData = useCallback(async () => {
        setLoading(true)
        try {
            const [ordersData, suppliersData, productsData] = await Promise.all([
                getPreOrders(),
                getSuppliers(false),
                getProducts()
            ])
            setPreOrders(ordersData)
            setSuppliers(suppliersData)
            setProducts(productsData)
        } catch {
            toast.error('Não foi possível carregar a lista de pedidos (pré-remessas).', 'Erro')
        } finally {
            setLoading(false)
        }
    }, [toast])

    useEffect(() => {
        loadAllData()
    }, [loadAllData])

    const openCount = useMemo(() => preOrders.filter((p) => p.status === 'OPEN').length, [preOrders])
    const convertedCount = useMemo(() => preOrders.filter((p) => p.status === 'CONVERTED').length, [preOrders])
    const canceledCount = useMemo(() => preOrders.filter((p) => p.status === 'CANCELED').length, [preOrders])

    const filteredPreOrders = useMemo(() => {
        return preOrders.filter((p) => {
            if (statusFilter !== 'ALL' && p.status !== statusFilter) return false
            if (!searchTerm.trim()) return true
            return (
                matchesSearch(p.supplierName, searchTerm, p.supplierDocument || undefined) ||
                matchesSearch(p.title || '', searchTerm) ||
                matchesSearch(p.notes || '', searchTerm) ||
                matchesSearch(`#${p.id}`, searchTerm) ||
                p.items.some((it) => matchesSearch(it.name, searchTerm))
            )
        })
    }, [preOrders, statusFilter, searchTerm])

    async function handleCancelPreOrder(po: PreOrder) {
        if (
            !window.confirm(
                `Deseja cancelar o Pedido #${po.id} (${po.title || po.supplierName})? Ele deixará de aparecer no Catálogo de Pré-pedidos e no Portal do Cliente.`
            )
        ) {
            return
        }
        try {
            await cancelPreOrder(po.id)
            toast.info(`Pedido #${po.id} cancelado.`, 'Pedido Cancelado')
            await loadAllData()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            toast.error(data?.message || data?.error || 'Não foi possível cancelar o pedido.', 'Erro')
        }
    }

    async function handleDeletePreOrder(po: PreOrder) {
        if (
            !window.confirm(
                `Deseja excluir permanentemente o Pedido #${po.id} (${po.title || po.supplierName})?`
            )
        ) {
            return
        }
        try {
            await deletePreOrder(po.id)
            toast.info(`Pedido #${po.id} excluído.`, 'Pedido Excluído')
            if (editingPreOrder?.id === po.id) setEditingPreOrder(null)
            await loadAllData()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            toast.error(data?.message || data?.error || 'Não foi possível excluir o pedido.', 'Erro')
        }
    }

    function handleEdit(po: PreOrder) {
        setEditingPreOrder(po)
        setActiveTab('form')
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Pedidos (Pré-Remessas)
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Monte listas de cotação por fornecedor com rateio de frete, divulgue no Catálogo de Pré-pedidos e converta em Remessa real ao conferir a chegada.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        to="/catalog?mode=preorders"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors"
                    >
                        <Share2 className="h-4 w-4 text-amber-600" />
                        <span>Catálogo de Pré-pedidos</span>
                    </Link>

                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                            type="button"
                            onClick={() => {
                                setEditingPreOrder(null)
                                setActiveTab('list')
                            }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'list'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <ClipboardList className="h-4 w-4" />
                            <span>Meus Pedidos ({preOrders.length})</span>
                            {openCount > 0 && (
                                <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full font-bold">
                                    {openCount} aberto{openCount === 1 ? '' : 's'}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEditingPreOrder(null)
                                setActiveTab('form')
                            }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'form'
                                    ? 'bg-white text-sky-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <PlusCircle className="h-4 w-4" />
                            <span>{editingPreOrder ? `Editando #${editingPreOrder.id}` : 'Novo Pedido'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Active Tab */}
            {activeTab === 'form' ? (
                <NewPreOrderForm
                    suppliers={suppliers}
                    products={products}
                    editingPreOrder={editingPreOrder}
                    onSupplierCreated={(created) =>
                        setSuppliers((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
                    }
                    onCancelEdit={() => {
                        setEditingPreOrder(null)
                        setActiveTab('list')
                    }}
                    onSuccess={async () => {
                        setEditingPreOrder(null)
                        await loadAllData()
                        setActiveTab('list')
                    }}
                />
            ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                    {/* Toolbar */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('ALL')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === 'ALL'
                                            ? 'bg-white text-slate-900 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Todos ({preOrders.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('OPEN')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === 'OPEN'
                                            ? 'bg-white text-amber-700 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Em Aberto ({openCount})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('CONVERTED')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === 'CONVERTED'
                                            ? 'bg-white text-emerald-700 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Convertidos ({convertedCount})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('CANCELED')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        statusFilter === 'CANCELED'
                                            ? 'bg-white text-slate-700 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Cancelados ({canceledCount})
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="relative flex-1 sm:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Buscar fornecedor, título ou espécie..."
                                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={loadAllData}
                                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                                title="Atualizar lista"
                            >
                                <RefreshCw className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Cards / List */}
                    {loading ? (
                        <div className="py-12 text-center text-xs text-slate-400">
                            Carregando pedidos...
                        </div>
                    ) : filteredPreOrders.length === 0 ? (
                        <div className="py-12 text-center space-y-3">
                            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                                <ClipboardList className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-slate-700">Nenhum pedido encontrado</p>
                                <p className="text-xs text-slate-500 mt-1">
                                    Crie um novo pedido (pré-remessa) para gerar o catálogo de pré-pedidos e depois efetivar a entrada no estoque.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveTab('form')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                            >
                                <PlusCircle className="h-4 w-4" />
                                <span>Criar Primeiro Pedido</span>
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredPreOrders.map((po) => {
                                const totalUnits = po.items.reduce((sum, i) => sum + i.quantity, 0)
                                const extraCosts = Number(po.freightCost || 0) + Number(po.otherCosts || 0)
                                const isOpen = po.status === 'OPEN'
                                const isConverted = po.status === 'CONVERTED'

                                return (
                                    <div
                                        key={po.id}
                                        className="rounded-2xl border border-slate-200/80 p-4 hover:border-sky-200 transition-all space-y-3 bg-white"
                                    >
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-extrabold text-slate-900">
                                                        Pedido #{po.id}
                                                        {po.title ? ` — ${po.title}` : ''}
                                                    </span>
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                                            isOpen
                                                                ? 'bg-amber-100 text-amber-800'
                                                                : isConverted
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {isOpen && <Clock className="h-3 w-3" />}
                                                        {isConverted && <CheckCircle2 className="h-3 w-3" />}
                                                        {po.status === 'CANCELED' && <XCircle className="h-3 w-3" />}
                                                        {isOpen
                                                            ? 'Em Aberto (Pré-pedido)'
                                                            : isConverted
                                                            ? `Convertido → Remessa #${po.convertedShipmentId}`
                                                            : 'Cancelado'}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                                                        <Building2 className="h-3.5 w-3.5 text-sky-600" />
                                                        {po.supplierName}
                                                    </span>
                                                    {po.expectedArrivalDate && (
                                                        <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                                                            <Calendar className="h-3.5 w-3.5" />
                                                            Previsão: {formatDate(po.expectedArrivalDate)}
                                                        </span>
                                                    )}
                                                    <span>
                                                        {po.items.length} {po.items.length === 1 ? 'item' : 'itens'} ({totalUnits} un.)
                                                    </span>
                                                    <span className="font-mono font-bold text-slate-800">
                                                        Total: {formatCurrency(po.totalAmount)}
                                                        {extraCosts > 0 && (
                                                            <span className="text-amber-700 font-normal ml-1">
                                                                (c/ {formatCurrency(extraCosts)} frete/extras)
                                                            </span>
                                                        )}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {isOpen && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => navigate(`/catalog?mode=preorders&preOrderId=${po.id}`)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                                                            title="Gerar encarte PDF/JPEG apenas deste pedido"
                                                        >
                                                            <Share2 className="h-3.5 w-3.5" />
                                                            <span>Catálogo</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleEdit(po)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                                                            title="Editar itens, custos e fotos"
                                                        >
                                                            <Edit2 className="h-3.5 w-3.5" />
                                                            <span>Editar / Fotos</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => setConvertingPreOrder(po)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                                                            title="Conferir chegada e converter em remessa real atualizando estoque"
                                                        >
                                                            <Truck className="h-3.5 w-3.5" />
                                                            <span>Confirmar Chegada / Virar Remessa</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleCancelPreOrder(po)}
                                                            className="p-1.5 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer"
                                                            title="Cancelar pedido"
                                                        >
                                                            <XCircle className="h-4 w-4" />
                                                        </button>
                                                    </>
                                                )}

                                                {isConverted && (
                                                    <Link
                                                        to="/shipments"
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold"
                                                    >
                                                        <span>Ver Remessa #{po.convertedShipmentId}</span>
                                                        <ArrowRight className="h-3.5 w-3.5" />
                                                    </Link>
                                                )}

                                                {!isConverted && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeletePreOrder(po)}
                                                        className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                                        title="Excluir pedido"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Preview Strip of Items */}
                                        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                                            {po.items.slice(0, 8).map((item) => (
                                                <span
                                                    key={item.id}
                                                    className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-slate-700"
                                                >
                                                    <span className="font-bold text-slate-900">{item.quantity}x</span>
                                                    <span className="truncate max-w-[190px]">{item.name}</span>
                                                    <span className="font-mono font-semibold text-emerald-700">
                                                        R$ {Number(item.salePrice || 0).toFixed(2)}
                                                    </span>
                                                </span>
                                            ))}
                                            {po.items.length > 8 && (
                                                <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500">
                                                    +{po.items.length - 8} itens
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Modal de Conferência de Chegada & Conversão */}
            <ConvertPreOrderModal
                preOrder={convertingPreOrder}
                isOpen={!!convertingPreOrder}
                onClose={() => setConvertingPreOrder(null)}
                onConverted={async () => {
                    await loadAllData()
                }}
            />
        </div>
    )
}

export default PreOrders
