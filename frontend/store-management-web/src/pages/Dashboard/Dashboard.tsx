import {useEffect, useState, useCallback, useMemo, useRef} from 'react'
import {useNavigate} from 'react-router-dom'
import {
    TrendingUp,
    AlertTriangle,
    DollarSign,
    Package,
    Calendar,
    Sparkles,
    CheckCircle2,
    Calculator,
    ArrowUpRight,
    ShieldAlert,
    RefreshCw,
    CheckSquare,
    Square,
    Info,
    BarChart3,
    Table,
    PackagePlus,
    PackageX,
    Search,
    Fish,
    Layers,
    Clock,
    Receipt,
    X,
    Flame,
    Sliders,
    PieChart,
    AlignLeft,
    RotateCcw,
    History,
    Check,
    Trash2,
    ChevronDown,
    ChevronUp
} from 'lucide-react'
import {getDashboardSummary, getTopProducts} from '../../services/dashboardService'
import {createStockEntry, getProduct, getProducts, getStockLosses} from '../../services/productService'
import {getOrders} from '../../services/orderService'
import {getCurrentUser} from '../../services/authService'
import {getStockAlertSettings, fetchStockAlertSettings, type StockAlertSettings} from '../../services/settingsService'
import type {DashboardSummary, ProductSalesRanking, Product, StockLossResponse} from '../../types/product'
import type {OrderResponse} from '../../types/order'
import {matchesSearch} from '../../utils/searchUtils'
import {useToast} from '../../contexts/ToastContext'
import ReplenishmentForm from '../Products/ReplenishmentForm'

export interface ActiveAmortizationProduct {
    productId: number
    productName: string
    productType: 'LIVING' | 'PRODUCT'
    originalPrice: number
    appliedPrice: number
    projectedSales: number
}

export interface ActiveAmortizationBatch {
    id: string
    description: string
    totalTargetLoss: number
    recoveryDays: number
    startDate: string // YYYY-MM-DD
    endDate: string // YYYY-MM-DD
    status: 'ACTIVE' | 'EXPIRED' | 'REVERTED' | 'MAINTAINED'
    products: ActiveAmortizationProduct[]
    createdAt: string
}

interface DilutionItem {
    productId: number
    productName: string
    productType: 'LIVING' | 'PRODUCT'
    currentPrice: number
    projectedSales: number
    projectedRevenue: number
    suggestedPercent: number
    suggestedIncrease: number
    newPrice: number
    totalAmortized: number
    enabled: boolean
}

type DashboardTab = 'overview' | 'stock-alerts' | 'loss-dilution'

function toBRDate(isoDate: string): string {
    if (!isoDate) return ''
    const parts = isoDate.split('-')
    if (parts.length !== 3) return isoDate
    const [y, m, d] = parts
    return `${d}/${m}/${y}`
}

function parseBRDateToISO(brDate: string): string | null {
    const clean = brDate.trim()
    const match = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    if (!match) return null
    const [, d, m, y] = match
    const day = parseInt(d, 10)
    const month = parseInt(m, 10)
    const year = parseInt(y, 10)
    if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > 2100) {
        return null
    }
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

interface BrazilianDateInputProps {
    value: string // ISO 'YYYY-MM-DD'
    onChange: (isoValue: string) => void
}

function BrazilianDateInput({value, onChange}: BrazilianDateInputProps) {
    const [textValue, setTextValue] = useState(() => toBRDate(value))
    const hiddenDateInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        setTextValue(toBRDate(value))
    }, [value])

    function handleTextChange(raw: string) {
        const digits = raw.replace(/\D/g, '').slice(0, 8)
        let formatted = ''
        if (digits.length <= 2) {
            formatted = digits
        } else if (digits.length <= 4) {
            formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`
        } else {
            formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`
        }
        setTextValue(formatted)

        if (formatted.length === 10) {
            const iso = parseBRDateToISO(formatted)
            if (iso) {
                onChange(iso)
            }
        }
    }

    function handleNativeDateChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (e.target.value) {
            onChange(e.target.value)
            setTextValue(toBRDate(e.target.value))
        }
    }

    function openCalendar() {
        if (hiddenDateInputRef.current) {
            if ('showPicker' in HTMLInputElement.prototype) {
                hiddenDateInputRef.current.showPicker()
            } else {
                hiddenDateInputRef.current.focus()
            }
        }
    }

    return (
        <div className="relative inline-flex items-center">
            <input
                type="text"
                value={textValue}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="DD/MM/AAAA"
                maxLength={10}
                className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white placeholder-slate-500 focus:outline-hidden focus:border-sky-500 text-center"
            />
            <button
                type="button"
                onClick={openCalendar}
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Abrir calendário"
            >
                <Calendar className="h-3.5 w-3.5" />
            </button>
            <input
                ref={hiddenDateInputRef}
                type="date"
                value={value}
                onChange={handleNativeDateChange}
                className="absolute opacity-0 pointer-events-none w-0 h-0"
                tabIndex={-1}
                aria-hidden="true"
            />
        </div>
    )
}

interface DateRangeSelectorBarProps {
    startDate: string
    endDate: string
    preset: '7' | '30' | 'month' | '90'
    onPresetChange: (selected: '7' | '30' | 'month' | '90') => void
    onStartDateChange: (iso: string) => void
    onEndDateChange: (iso: string) => void
    onRefresh: () => void
    title?: string
}

function DateRangeSelectorBar({
    startDate,
    endDate,
    preset,
    onPresetChange,
    onStartDateChange,
    onEndDateChange,
    onRefresh,
    title,
}: DateRangeSelectorBarProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 p-3 rounded-2xl border border-slate-800 text-white shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
                {title && (
                    <span className="text-xs font-semibold text-sky-400 mr-1 hidden sm:inline">
                        {title}:
                    </span>
                )}
                <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
                    <button
                        type="button"
                        onClick={() => onPresetChange('7')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === '7' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        7 dias
                    </button>
                    <button
                        type="button"
                        onClick={() => onPresetChange('30')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === '30' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        30 dias
                    </button>
                    <button
                        type="button"
                        onClick={() => onPresetChange('month')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === 'month' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        Este Mês
                    </button>
                    <button
                        type="button"
                        onClick={() => onPresetChange('90')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            preset === '90' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        90 dias
                    </button>
                </div>

                <div className="h-4 w-px bg-slate-700 mx-1 hidden sm:block" />

                <div className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-xl border border-slate-700">
                    <span className="text-[11px] text-slate-400 font-medium">De:</span>
                    <BrazilianDateInput value={startDate} onChange={onStartDateChange} />
                    <span className="text-[11px] text-slate-400 font-medium">até:</span>
                    <BrazilianDateInput value={endDate} onChange={onEndDateChange} />
                </div>
            </div>

            <button
                type="button"
                onClick={onRefresh}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer border border-slate-700 ml-auto"
                title="Recarregar dados do período"
            >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Atualizar</span>
            </button>
        </div>
    )
}

function Dashboard() {
    const {toast} = useToast()
    const currentUser = getCurrentUser()

    // Dashboard main tab state
    const [activeTab, setActiveTab] = useState<DashboardTab>('overview')

    // Date filter state (default: last 30 days)
    const [preset, setPreset] = useState<'7' | '30' | 'month' | '90'>('30')
    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setDate(d.getDate() - 30)
        return d.toISOString().split('T')[0]
    })
    const [endDate, setEndDate] = useState(() => {
        return new Date().toISOString().split('T')[0]
    })

    // Ranking options
    const [topLimit, setTopLimit] = useState<number>(10)
    const [sortBy, setSortBy] = useState<'quantity' | 'revenue'>('quantity')
    const [rankingViewMode, setRankingViewMode] = useState<'columns' | 'bars' | 'donut' | 'table'>('columns')

    // Data state
    const [summary, setSummary] = useState<DashboardSummary | null>(null)
    const [topProducts, setTopProducts] = useState<ProductSalesRanking[]>([])
    const [allProducts, setAllProducts] = useState<Product[]>([])
    const [allOrders, setAllOrders] = useState<OrderResponse[]>([])
    const [registeredLosses, setRegisteredLosses] = useState<StockLossResponse[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [hoveredDay, setHoveredDay] = useState<{
        date: string
        label: string
        revenue: number
        ordersCount: number
    } | null>(null)

    // Stock Alerts Filter & Threshold State (Configurable in Settings)
    const navigate = useNavigate()
    const [stockAlertSettings, setStockAlertSettings] = useState<StockAlertSettings>(() => getStockAlertSettings())
    const [stockAlertFilter, setStockAlertFilter] = useState<'ALL' | 'OUT' | 'CRITICAL' | 'LOW'>('ALL')
    const [stockTypeFilter, setStockTypeFilter] = useState<'ALL' | 'LIVING' | 'PRODUCT'>('ALL')
    const [stockSearchTerm, setStockSearchTerm] = useState('')

    // Quick Replenishment Modal State
    const [replenishModalProduct, setReplenishModalProduct] = useState<Product | null>(null)

    // Loss Dilution Simulator state
    const [lossInputMode, setLossInputMode] = useState<'registered' | 'manual'>('registered')
    const [selectedLossIds, setSelectedLossIds] = useState<number[]>([])
    const [lossSearchTerm, setLossSearchTerm] = useState('')
    const [lossDescription, setLossDescription] = useState('')
    const [lossAmount, setLossAmount] = useState('')
    const [recoveryDays, setRecoveryDays] = useState('30')
    const [dilutionProductsCount, setDilutionProductsCount] = useState<number>(5)
    const [dilutionCategory, setDilutionCategory] = useState<'ALL' | 'PRODUCT' | 'LIVING'>('ALL')
    const [roundingStep, setRoundingStep] = useState<'5cents' | '10cents' | 'none'>('5cents')
    const [simulationResults, setSimulationResults] = useState<DilutionItem[] | null>(null)
    const [simulating, setSimulating] = useState(false)
    const [applyingChanges, setApplyingChanges] = useState(false)
    const [applySuccessMessage, setApplySuccessMessage] = useState<string | null>(null)

    // Active Amortization Batches
    const [activeBatches, setActiveBatches] = useState<ActiveAmortizationBatch[]>(() => {
        try {
            return JSON.parse(localStorage.getItem('bamba_active_amortizations') || '[]')
        } catch {
            return []
        }
    })
    const [expandedBatchIds, setExpandedBatchIds] = useState<string[]>([])

    // Primary Data Loader
    const fetchData = useCallback(async () => {
        setLoading(true)
        setError(null)
        fetchStockAlertSettings().then(setStockAlertSettings).catch(() => {})
        try {
            const fromIso = `${startDate}T00:00:00`
            const toIso = `${endDate}T23:59:59`

            const [summaryData, rankingData, productsData, ordersData, lossesData] = await Promise.all([
                getDashboardSummary(fromIso, toIso).catch(() => null),
                getTopProducts(fromIso, toIso, topLimit, sortBy).catch(() => []),
                getProducts().catch(() => []),
                getOrders({ from: fromIso, to: toIso }).catch(() => []),
                getStockLosses().catch(() => [])
            ])

            setSummary(summaryData)
            setTopProducts(rankingData)
            setAllProducts(productsData)
            setAllOrders(ordersData)
            setRegisteredLosses(lossesData)
            setStockAlertSettings(getStockAlertSettings())
        } catch {
            setError('Não foi possível carregar as métricas do painel.')
        } finally {
            setLoading(false)
        }
    }, [startDate, endDate, topLimit, sortBy])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    // Handle preset buttons
    function handlePresetChange(selected: '7' | '30' | 'month' | '90') {
        setPreset(selected)
        const today = new Date()
        const end = today.toISOString().split('T')[0]
        const start = new Date()

        if (selected === '7') {
            start.setDate(today.getDate() - 7)
        } else if (selected === '30') {
            start.setDate(today.getDate() - 30)
        } else if (selected === '90') {
            start.setDate(today.getDate() - 90)
        } else if (selected === 'month') {
            start.setDate(1)
        }

        setStartDate(start.toISOString().split('T')[0])
        setEndDate(end)
    }

    // ==========================================
    // COMPUTED METRICS & CHARTS DATA
    // ==========================================

    // Daily Sales Timeline data for the interactive chart
    const dailySalesData = useMemo(() => {
        if (!allOrders || allOrders.length === 0) return []

        const paidOrders = allOrders.filter((o) => {
            if (o.status !== 'PAID' || !o.createdAt) return false
            const datePart = o.createdAt.split('T')[0]
            return datePart >= startDate && datePart <= endDate
        })

        const dayMap = new Map<string, {date: string; label: string; revenue: number; ordersCount: number}>()

        const start = new Date(startDate + 'T00:00:00')
        const end = new Date(endDate + 'T23:59:59')
        const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))

        if (diffDays <= 35) {
            const curr = new Date(start)
            while (curr <= end) {
                const dateStr = curr.toISOString().split('T')[0]
                const dayOfWeek = curr.toLocaleDateString('pt-BR', {weekday: 'short'}).replace('.', '')
                const dayMonth = curr.toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'})
                dayMap.set(dateStr, {
                    date: dateStr,
                    label: `${dayOfWeek}, ${dayMonth}`,
                    revenue: 0,
                    ordersCount: 0
                })
                curr.setDate(curr.getDate() + 1)
            }
        }

        for (const order of paidOrders) {
            const dateStr = order.createdAt.split('T')[0]
            const existing = dayMap.get(dateStr)
            if (existing) {
                existing.revenue += Number(order.totalPrice || 0)
                existing.ordersCount += 1
            } else {
                const d = new Date(dateStr + 'T00:00:00')
                const dayOfWeek = d.toLocaleDateString('pt-BR', {weekday: 'short'}).replace('.', '')
                const dayMonth = d.toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'})
                dayMap.set(dateStr, {
                    date: dateStr,
                    label: `${dayOfWeek}, ${dayMonth}`,
                    revenue: Number(order.totalPrice || 0),
                    ordersCount: 1
                })
            }
        }

        return Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date))
    }, [allOrders, startDate, endDate])

    const maxDailyRevenue = useMemo(() => {
        return Math.max(1, ...dailySalesData.map((d) => d.revenue))
    }, [dailySalesData])

    const peakDay = useMemo(() => {
        if (dailySalesData.length === 0) return null
        return dailySalesData.reduce((max, d) => (d.revenue > max.revenue ? d : max), dailySalesData[0])
    }, [dailySalesData])

    const paidOrdersInPeriodCount = useMemo(() => {
        return dailySalesData.reduce((acc, d) => acc + d.ordersCount, 0)
    }, [dailySalesData])

    const averageTicket = useMemo(() => {
        const totalRev = Number(summary?.revenue || 0)
        return paidOrdersInPeriodCount > 0 ? totalRev / paidOrdersInPeriodCount : 0
    }, [summary, paidOrdersInPeriodCount])

    // Living vs Product revenue breakdown
    const categoryBreakdown = useMemo(() => {
        if (!allOrders || !allProducts || allOrders.length === 0) {
            return {livingRevenue: 0, productRevenue: 0, livingPercent: 50, productPercent: 50}
        }

        const prodMap = new Map<number, Product>(allProducts.map((p) => [p.id, p]))
        const paidOrders = allOrders.filter((o) => {
            if (o.status !== 'PAID' || !o.createdAt) return false
            const datePart = o.createdAt.split('T')[0]
            return datePart >= startDate && datePart <= endDate
        })

        let livingRev = 0
        let prodRev = 0

        for (const order of paidOrders) {
            for (const item of order.items) {
                const prod = prodMap.get(item.productId)
                const itemSubtotal = Number(item.subtotal || item.quantity * item.unitPrice || 0)
                if (prod?.type === 'LIVING') {
                    livingRev += itemSubtotal
                } else {
                    prodRev += itemSubtotal
                }
            }
        }

        const total = livingRev + prodRev
        const livingPercent = total > 0 ? (livingRev / total) * 100 : 50
        const productPercent = total > 0 ? (prodRev / total) * 100 : 50

        return {
            livingRevenue: livingRev,
            productRevenue: prodRev,
            livingPercent,
            productPercent
        }
    }, [allOrders, allProducts, startDate, endDate])

    // Pending Orders count & total in store
    const pendingOrders = useMemo(() => {
        return (allOrders || []).filter((o) => o.status === 'PENDING')
    }, [allOrders])

    const totalPendingAmount = useMemo(() => {
        return pendingOrders.reduce((acc, o) => acc + Number(o.totalPrice || 0), 0)
    }, [pendingOrders])

    // Stock Alert Lists (Esgotado, Crítico e Baixo Estoque)
    const outOfStockProducts = useMemo(() => {
        return (allProducts || []).filter((p) => p.active && Number(p.quantity || 0) <= 0)
    }, [allProducts])

    const criticalStockProducts = useMemo(() => {
        return (allProducts || []).filter(
            (p) =>
                p.active &&
                Number(p.quantity || 0) > 0 &&
                Number(p.quantity || 0) <= stockAlertSettings.criticalStockThreshold
        )
    }, [allProducts, stockAlertSettings.criticalStockThreshold])

    const lowStockProducts = useMemo(() => {
        return (allProducts || []).filter(
            (p) =>
                p.active &&
                Number(p.quantity || 0) > stockAlertSettings.criticalStockThreshold &&
                Number(p.quantity || 0) <= stockAlertSettings.lowStockThreshold
        )
    }, [allProducts, stockAlertSettings.criticalStockThreshold, stockAlertSettings.lowStockThreshold])

    const allAlertProducts = useMemo(() => {
        return [...outOfStockProducts, ...criticalStockProducts, ...lowStockProducts]
    }, [outOfStockProducts, criticalStockProducts, lowStockProducts])

    const filteredAlertProducts = useMemo(() => {
        return allAlertProducts.filter((p) => {
            const qty = Number(p.quantity || 0)
            if (stockAlertFilter === 'OUT' && qty > 0) return false
            if (stockAlertFilter === 'CRITICAL' && (qty <= 0 || qty > stockAlertSettings.criticalStockThreshold)) return false
            if (stockAlertFilter === 'LOW' && (qty <= stockAlertSettings.criticalStockThreshold || qty > stockAlertSettings.lowStockThreshold)) return false

            if (stockTypeFilter === 'LIVING' && p.type !== 'LIVING') return false
            if (stockTypeFilter === 'PRODUCT' && p.type !== 'PRODUCT') return false

            if (stockSearchTerm.trim() && !matchesSearch(p.name, stockSearchTerm, p.barcode)) {
                return false
            }

            return true
        })
    }, [allAlertProducts, stockAlertFilter, stockTypeFilter, stockSearchTerm, stockAlertSettings])

    // Max ranking value for top selling horizontal bar chart
    const maxRankingVal = useMemo(() => {
        if (!topProducts || topProducts.length === 0) return 1
        return Math.max(
            1,
            ...topProducts.map((p) => (sortBy === 'quantity' ? Number(p.quantitySold) : Number(p.revenue)))
        )
    }, [topProducts, sortBy])

    // ==========================================
    // LOSS DILUTION SIMULATOR LOGIC
    // ==========================================
    function calculateDilutionItems(
        baseItems: DilutionItem[],
        loss: number,
        rounding: '5cents' | '10cents' | 'none'
    ): DilutionItem[] {
        const activeItems = baseItems.filter((i) => i.enabled)
        const totalActiveRevenue = activeItems.reduce((acc, i) => acc + i.projectedRevenue, 0)

        if (totalActiveRevenue <= 0 || loss <= 0) {
            return baseItems.map((item) => ({
                ...item,
                suggestedPercent: 0,
                suggestedIncrease: 0,
                newPrice: item.currentPrice,
                totalAmortized: 0,
            }))
        }

        const uniformMultiplier = loss / totalActiveRevenue
        const uniformPercent = uniformMultiplier * 100

        return baseItems.map((item) => {
            if (!item.enabled) {
                return {
                    ...item,
                    suggestedPercent: 0,
                    suggestedIncrease: 0,
                    newPrice: item.currentPrice,
                    totalAmortized: 0,
                }
            }

            const rawIncrease = item.currentPrice * uniformMultiplier
            let roundedIncrease: number

            if (rounding === '5cents') {
                roundedIncrease = Math.max(0.05, Math.round(rawIncrease * 20) / 20)
            } else if (rounding === '10cents') {
                roundedIncrease = Math.max(0.1, Math.round(rawIncrease * 10) / 10)
            } else {
                roundedIncrease = Math.max(0.01, Number(rawIncrease.toFixed(2)))
            }

            const newPrice = Number((item.currentPrice + roundedIncrease).toFixed(2))
            const totalAmort = Number((roundedIncrease * item.projectedSales).toFixed(2))

            return {
                ...item,
                suggestedPercent: Number(uniformPercent.toFixed(2)),
                suggestedIncrease: Number(roundedIncrease.toFixed(2)),
                newPrice,
                totalAmortized: totalAmort,
            }
        })
    }

    async function handleSimulateDilution() {
        const loss = Number(lossAmount)
        const days = Number(recoveryDays)
        if (!loss || loss <= 0 || !days || days <= 0) {
            alert('Por favor, informe um valor de perda válido e o período em dias.')
            return
        }

        if (topProducts.length === 0) {
            alert('Não há produtos com histórico de vendas no período para calcular a diluição.')
            return
        }

        setSimulating(true)
        try {
            const productMap = new Map<number, Product>(allProducts.map((p) => [p.id, p]))

            let eligibleRankings = topProducts.map((p) => {
                const prod = productMap.get(p.productId)
                const prodType: 'LIVING' | 'PRODUCT' = prod?.type || 'PRODUCT'
                const currentCataloguePrice =
                    prod?.salePrice && Number(prod.salePrice) > 0
                        ? Number(prod.salePrice)
                        : p.quantitySold > 0
                          ? Number(p.revenue) / Number(p.quantitySold)
                          : 1

                return {
                    ...p,
                    productType: prodType,
                    currentCataloguePrice,
                }
            })

            if (dilutionCategory === 'LIVING') {
                eligibleRankings = eligibleRankings.filter((p) => p.productType === 'LIVING')
            } else if (dilutionCategory === 'PRODUCT') {
                eligibleRankings = eligibleRankings.filter((p) => p.productType === 'PRODUCT')
            }

            if (eligibleRankings.length === 0) {
                alert(
                    `Nenhum item do tipo "${
                        dilutionCategory === 'LIVING' ? 'Ser-vivo' : 'Produto/Seco'
                    }" encontrado no ranking de vendas para o período selecionado.`
                )
                return
            }

            const targetProducts = eligibleRankings.slice(0, dilutionProductsCount)

            const filterDaysRange = Math.max(
                1,
                Math.round(
                    (new Date(endDate).getTime() - new Date(startDate).getTime()) /
                        (1000 * 60 * 60 * 24)
                )
            )

            const initialItems: DilutionItem[] = targetProducts.map((p) => {
                const dailyRate = Math.max(0.1, Number(p.quantitySold) / filterDaysRange)
                const projectedSales = Math.max(1, Math.round(dailyRate * days))
                const currentPrice = Number(p.currentCataloguePrice.toFixed(2))
                const projectedRevenue = currentPrice * projectedSales

                return {
                    productId: p.productId,
                    productName: p.productName,
                    productType: p.productType,
                    currentPrice,
                    projectedSales,
                    projectedRevenue,
                    suggestedPercent: 0,
                    suggestedIncrease: 0,
                    newPrice: currentPrice,
                    totalAmortized: 0,
                    enabled: true,
                }
            })

            const calculated = calculateDilutionItems(initialItems, loss, roundingStep)
            setSimulationResults(calculated)
            setApplySuccessMessage(null)
        } catch (err) {
            console.error(err)
            alert('Erro ao calcular simulação de diluição.')
        } finally {
            setSimulating(false)
        }
    }

    function handleToggleItem(productId: number) {
        if (!simulationResults) return
        const loss = Number(lossAmount)
        const updated = simulationResults.map((item) =>
            item.productId === productId ? {...item, enabled: !item.enabled} : item
        )
        const recalculated = calculateDilutionItems(updated, loss, roundingStep)
        setSimulationResults(recalculated)
    }

    function handleRoundingChange(newStep: '5cents' | '10cents' | 'none') {
        setRoundingStep(newStep)
        if (simulationResults) {
            const loss = Number(lossAmount)
            const recalculated = calculateDilutionItems(simulationResults, loss, newStep)
            setSimulationResults(recalculated)
        }
    }

    async function handleApplyIncreases() {
        if (!simulationResults) return
        const activeItems = simulationResults.filter((i) => i.enabled && i.suggestedIncrease > 0)
        if (activeItems.length === 0) {
            alert('Nenhum produto ativo com aumento sugerido para aplicar.')
            return
        }

        const confirmed = window.confirm(
            `Deseja realmente aplicar o aumento de preço proporcional nos ${activeItems.length} produtos selecionados?`
        )
        if (!confirmed) return

        setApplyingChanges(true)
        setApplySuccessMessage(null)
        try {
            const batchProducts: ActiveAmortizationProduct[] = []

            for (const item of activeItems) {
                const product = await getProduct(item.productId)
                const originalSale = Number(product.salePrice)
                const newSale = item.newPrice

                await createStockEntry({
                    productId: item.productId,
                    quantity: 0,
                    costPrice: Number(product.costPrice),
                    salePrice: newSale,
                })

                batchProducts.push({
                    productId: item.productId,
                    productName: item.productName,
                    productType: item.productType,
                    originalPrice: originalSale,
                    appliedPrice: newSale,
                    projectedSales: item.projectedSales
                })
            }

            const todayStr = new Date().toISOString().split('T')[0]
            const endObj = new Date()
            endObj.setDate(endObj.getDate() + Number(recoveryDays || 30))
            const endStr = endObj.toISOString().split('T')[0]

            const newBatch: ActiveAmortizationBatch = {
                id: `batch_${Date.now()}`,
                description: lossDescription.trim() || 'Amortização de Perdas',
                totalTargetLoss: Number(lossAmount),
                recoveryDays: Number(recoveryDays || 30),
                startDate: todayStr,
                endDate: endStr,
                status: 'ACTIVE',
                products: batchProducts,
                createdAt: new Date().toISOString()
            }

            const updatedBatches = [newBatch, ...activeBatches]
            setActiveBatches(updatedBatches)
            localStorage.setItem('bamba_active_amortizations', JSON.stringify(updatedBatches))

            const msg = `Preços atualizados com sucesso no catálogo! A perda foi diluída proporcionalmente em ${activeItems.length} produtos e o lote de amortização foi iniciado.`
            setApplySuccessMessage(msg)
            toast.success(msg, 'Preços Atualizados')
            setSimulationResults(null)
            setLossAmount('')
            setLossDescription('')
            setSelectedLossIds([])
            fetchData()
        } catch (err) {
            console.error(err)
            toast.error('Ocorreu um erro ao atualizar os preços de alguns produtos.', 'Erro na Atualização')
        } finally {
            setApplyingChanges(false)
        }
    }

    async function handleRevertBatch(batch: ActiveAmortizationBatch) {
        const confirmed = window.confirm(
            `Deseja realmente reverter os preços dos ${batch.products.length} produtos do lote "${batch.description}" para os valores originais?`
        )
        if (!confirmed) return

        setApplyingChanges(true)
        try {
            for (const item of batch.products) {
                const product = await getProduct(item.productId)
                await createStockEntry({
                    productId: item.productId,
                    quantity: 0,
                    costPrice: Number(product.costPrice),
                    salePrice: item.originalPrice
                })
            }

            const updated = activeBatches.map((b) =>
                b.id === batch.id ? {...b, status: 'REVERTED' as const} : b
            )
            setActiveBatches(updated)
            localStorage.setItem('bamba_active_amortizations', JSON.stringify(updated))
            toast.success(`Preços do lote "${batch.description}" revertidos com sucesso!`, 'Preços Revertidos')
            fetchData()
        } catch {
            toast.error('Erro ao reverter alguns produtos.', 'Erro na Reversão')
        } finally {
            setApplyingChanges(false)
        }
    }

    function handleMaintainBatch(batch: ActiveAmortizationBatch) {
        const updated = activeBatches.map((b) =>
            b.id === batch.id ? {...b, status: 'MAINTAINED' as const} : b
        )
        setActiveBatches(updated)
        localStorage.setItem('bamba_active_amortizations', JSON.stringify(updated))
        toast.success(`Novos preços mantidos como padrão definitivo para o lote "${batch.description}".`, 'Preços Mantidos')
    }

    function handleDeleteBatchRecord(batchId: string) {
        const confirmed = window.confirm('Deseja remover este registro do histórico de amortizações?')
        if (!confirmed) return
        const updated = activeBatches.filter((b) => b.id !== batchId)
        setActiveBatches(updated)
        localStorage.setItem('bamba_active_amortizations', JSON.stringify(updated))
        toast.success('Registro de amortização removido do histórico.', 'Histórico Atualizado')
    }

    function getBatchProgress(batch: ActiveAmortizationBatch) {
        const start = new Date(batch.startDate).getTime()
        const now = new Date().getTime()
        const elapsedDays = Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)))
        const remainingDays = Math.max(0, batch.recoveryDays - elapsedDays)
        const isExpired = elapsedDays >= batch.recoveryDays
        const progressPercent = Math.min(100, Math.round((elapsedDays / batch.recoveryDays) * 100))

        return {
            elapsedDays,
            remainingDays,
            isExpired,
            progressPercent
        }
    }

    function handleToggleRegisteredLoss(loss: StockLossResponse) {
        let nextIds: number[]
        if (selectedLossIds.includes(loss.id)) {
            nextIds = selectedLossIds.filter((id) => id !== loss.id)
        } else {
            nextIds = [...selectedLossIds, loss.id]
        }
        setSelectedLossIds(nextIds)

        const selectedLosses = registeredLosses.filter((l) => nextIds.includes(l.id))
        const totalCost = selectedLosses.reduce(
            (acc, l) => acc + (Number(l.totalCostPrice) || (Number(l.unitCostPrice) * (l.quantity || 1))),
            0
        )
        setLossAmount(totalCost > 0 ? totalCost.toFixed(2) : '')

        const descriptions = selectedLosses
            .map((l) => `${l.productName} (${l.quantity}x - ${l.reason || 'Baixa'})`)
            .join('; ')
        setLossDescription(descriptions)
    }

    const filteredRegisteredLosses = useMemo(() => {
        if (!registeredLosses || registeredLosses.length === 0) return []
        if (!lossSearchTerm.trim()) return registeredLosses
        return registeredLosses.filter(
            (l) =>
                matchesSearch(l.productName, lossSearchTerm) ||
                (l.reason && matchesSearch(l.reason, lossSearchTerm))
        )
    }, [registeredLosses, lossSearchTerm])

    const categoryDistribution = useMemo(() => {
        let livingRev = 0
        let livingQty = 0
        let productRev = 0
        let productQty = 0

        allOrders.forEach((o) => {
            if (o.status !== 'CANCELED' && o.items) {
                o.items.forEach((item) => {
                    const prod = allProducts.find((p) => p.id === item.productId)
                    const rev = Number(item.subtotal || item.unitPrice * item.quantity)
                    if (prod?.type === 'LIVING') {
                        livingRev += rev
                        livingQty += item.quantity
                    } else {
                        productRev += rev
                        productQty += item.quantity
                    }
                })
            }
        })

        const totalRev = livingRev + productRev
        const livingPercent = totalRev > 0 ? (livingRev / totalRev) * 100 : 50
        const productPercent = totalRev > 0 ? (productRev / totalRev) * 100 : 50

        return {
            livingRev,
            livingQty,
            productRev,
            productQty,
            totalRev,
            livingPercent,
            productPercent
        }
    }, [allOrders, allProducts])

    const lossStats = useMemo(() => {
        const cost = summary?.lossCost ?? 0
        const salesVal = summary?.lossSalesValue ?? 0
        const count = registeredLosses.length

        const reasonsMap: Record<string, { count: number; totalCost: number }> = {}
        registeredLosses.forEach((l) => {
            const r = l.reason || 'Não informado'
            if (!reasonsMap[r]) reasonsMap[r] = { count: 0, totalCost: 0 }
            reasonsMap[r].count += l.quantity || 1
            reasonsMap[r].totalCost += Number(l.totalCostPrice) || (Number(l.unitCostPrice) * (l.quantity || 1))
        })

        return {
            cost,
            salesVal,
            count,
            reasonsList: Object.entries(reasonsMap).sort((a, b) => b[1].totalCost - a[1].totalCost)
        }
    }, [summary, registeredLosses])

    const expiredBatchesCount = useMemo(() => {
        return activeBatches.filter((b) => b.status === 'ACTIVE' && getBatchProgress(b).isExpired).length
    }, [activeBatches])

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-16">
            {/* Top Header & Security Banner */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider mb-1">
                        <ShieldAlert className="h-4 w-4" />
                        <span>Painel Gerencial Bamba Aqua • {currentUser.name}</span>
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Centro de Gestão & Indicadores
                    </h1>
                    <p className="text-slate-400 text-xs mt-1">
                        Acompanhe faturamento, gráficos de giro, contas a receber, alertas de estoque e compensação inteligente.
                    </p>
                </div>
            </div>

            {/* Dashboard Navigation Tabs (Moved directly below top header) */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
                <button
                    type="button"
                    onClick={() => setActiveTab('overview')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === 'overview'
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                    }`}
                >
                    <BarChart3 className="h-4 w-4" />
                    <span>Métricas Financeiras & Vendas</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('stock-alerts')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === 'stock-alerts'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                    }`}
                >
                    <AlertTriangle className="h-4 w-4" />
                    <span>Central de Alertas de Estoque</span>
                    {allAlertProducts.length > 0 && (
                        <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                activeTab === 'stock-alerts'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-rose-100 text-rose-700'
                            }`}
                        >
                            {allAlertProducts.length}
                        </span>
                    )}
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('loss-dilution')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === 'loss-dilution'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                    }`}
                >
                    <Calculator className="h-4 w-4" />
                    <span>Amortizador de Perdas</span>
                    {expiredBatchesCount > 0 ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-400 text-amber-950 animate-pulse">
                            {expiredBatchesCount} a revisar
                        </span>
                    ) : activeBatches.length > 0 ? (
                        <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                activeTab === 'loss-dilution'
                                    ? 'bg-indigo-500 text-white'
                                    : 'bg-slate-100 text-slate-700'
                            }`}
                        >
                            {activeBatches.filter((b) => b.status === 'ACTIVE').length}
                        </span>
                    ) : null}
                </button>
            </div>

            {error && (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
                    {error}
                </div>
            )}

            {/* ======================================================== */}
            {/* TAB 1: MÉTRICAS FINANCEIRAS & VENDAS                     */}
            {/* ======================================================== */}
            {activeTab === 'overview' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                    {/* Period Controls with Brazilian Date Format */}
                    <DateRangeSelectorBar
                        startDate={startDate}
                        endDate={endDate}
                        preset={preset}
                        onPresetChange={handlePresetChange}
                        onStartDateChange={setStartDate}
                        onEndDateChange={setEndDate}
                        onRefresh={fetchData}
                        title="Período Financeiro"
                    />

                    {/* 5 Financial & Operational KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                        {/* 1. Faturamento */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-2">
                                <span className="text-xs font-medium">Faturamento no Período</span>
                                <DollarSign className="h-4 w-4 text-emerald-600" />
                            </div>
                            <p className="text-2xl font-black text-slate-900">
                                R$ {summary ? Number(summary.revenue || 0).toFixed(2) : '0,00'}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                                {paidOrdersInPeriodCount} venda(s) quitada(s) no período
                            </p>
                        </div>

                        {/* 2. Lucro Bruto */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-2">
                                <span className="text-xs font-medium">Lucro Bruto Estimado</span>
                                <TrendingUp className="h-4 w-4 text-sky-600" />
                            </div>
                            <p className="text-2xl font-black text-sky-700">
                                R$ {summary ? Number(summary.grossProfit || 0).toFixed(2) : '0,00'}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                                Margem: {summary && summary.revenue > 0 ? ((summary.grossProfit / summary.revenue) * 100).toFixed(1) : '0'}% sobre vendas
                            </p>
                        </div>

                        {/* 3. Ticket Médio */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-2">
                                <span className="text-xs font-medium">Ticket Médio por Venda</span>
                                <Receipt className="h-4 w-4 text-indigo-600" />
                            </div>
                            <p className="text-2xl font-black text-slate-900">
                                R$ {averageTicket.toFixed(2)}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                                Média gasta por transação quitada
                            </p>
                        </div>

                        {/* 4. Contas a Receber (Pendentes) */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-2">
                                <span className="text-xs font-medium">Contas a Receber</span>
                                <Clock className="h-4 w-4 text-amber-600" />
                            </div>
                            <p className="text-2xl font-black text-amber-700">
                                R$ {totalPendingAmount.toFixed(2)}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                                {pendingOrders.length} pedido(s) aguardando quitação
                            </p>
                        </div>

                        {/* 5. Baixas & Perdas no Período */}
                        <div className="bg-white p-5 rounded-2xl border border-rose-200/80 shadow-xs bg-gradient-to-br from-white via-white to-rose-50/20">
                            <div className="flex items-center justify-between text-slate-500 mb-2">
                                <span className="text-xs font-bold text-rose-800">Baixas & Perdas</span>
                                <AlertTriangle className="h-4 w-4 text-rose-600" />
                            </div>
                            <p className="text-2xl font-black text-rose-700">
                                R$ {lossStats.cost.toFixed(2)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-1">
                                Venda perdida: R$ {lossStats.salesVal.toFixed(2)} ({lossStats.count} baixas)
                            </p>
                        </div>
                    </div>

                    {/* Top Row: Daily Sales Trend Chart + Quick Distribution Panel */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Daily Sales Bar Chart (Span 2 cols) */}
                        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <TrendingUp className="h-4 w-4 text-sky-600" />
                                        <h2 className="text-sm font-bold text-slate-900">
                                            Evolução de Faturamento Diário
                                        </h2>
                                    </div>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Distribuição de vendas no período selecionado ({toBRDate(startDate)} até {toBRDate(endDate)})
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    {hoveredDay ? (
                                        <div className="flex items-center gap-2 bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs font-semibold shadow-md animate-in fade-in zoom-in-95">
                                            <Calendar className="h-3.5 w-3.5 text-sky-400" />
                                            <span className="font-bold text-slate-200">{hoveredDay.label}:</span>
                                            <span className="text-emerald-400 font-mono font-black">
                                                R$ {hoveredDay.revenue.toFixed(2)}
                                            </span>
                                            <span className="text-slate-400 text-[11px]">
                                                ({hoveredDay.ordersCount} {hoveredDay.ordersCount === 1 ? 'venda' : 'vendas'})
                                            </span>
                                        </div>
                                    ) : peakDay && peakDay.revenue > 0 ? (
                                        <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-lg text-xs font-medium">
                                            <Flame className="h-3.5 w-3.5 text-emerald-600" />
                                            <span>
                                                Pico: <strong>R$ {peakDay.revenue.toFixed(2)}</strong> ({peakDay.label})
                                            </span>
                                        </div>
                                    ) : null}
                                </div>
                            </div>

                            {/* Daily Bar Chart Visualization */}
                            {dailySalesData.length === 0 || maxDailyRevenue <= 1 ? (
                                <div className="py-16 text-center text-xs text-slate-400">
                                    Nenhuma venda quitada no período selecionado para traçar o gráfico.
                                </div>
                            ) : (
                                <div className="space-y-3 pt-2">
                                    {/* Chart Columns container */}
                                    <div className="flex items-end gap-1.5 sm:gap-2 h-48 pt-12 pb-2 px-1 border-b border-slate-100 relative">
                                        {dailySalesData.map((d, index) => {
                                            const heightPct = Math.min(100, Math.max(4, (d.revenue / maxDailyRevenue) * 100))
                                            const isPeak = peakDay && peakDay.date === d.date && d.revenue > 0
                                            const isNearLeft = index < 3
                                            const isNearRight = index > dailySalesData.length - 4
                                            const tooltipAlign = isNearLeft
                                                ? 'left-0'
                                                : isNearRight
                                                ? 'right-0'
                                                : 'left-1/2 -translate-x-1/2'

                                            return (
                                                <div
                                                    key={d.date}
                                                    onMouseEnter={() => setHoveredDay(d)}
                                                    onMouseLeave={() => setHoveredDay(null)}
                                                    className="flex-1 min-w-[12px] max-w-[42px] h-full flex flex-col items-center justify-end group relative cursor-pointer"
                                                >
                                                    {/* Tooltip on hover */}
                                                    <div
                                                        className={`absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center bg-slate-900 text-white text-[10px] py-1.5 px-2.5 rounded-xl shadow-2xl z-30 pointer-events-none whitespace-nowrap animate-in fade-in zoom-in-95 ${tooltipAlign}`}
                                                    >
                                                        <span className="font-bold text-slate-200">{d.label}</span>
                                                        <span className="text-emerald-400 font-mono font-black text-xs">
                                                            R$ {d.revenue.toFixed(2)}
                                                        </span>
                                                        <span className="text-slate-400 text-[10px]">
                                                            {d.ordersCount} {d.ordersCount === 1 ? 'venda' : 'vendas'}
                                                        </span>
                                                    </div>

                                                    {/* Bar element */}
                                                    <div
                                                        style={{height: `${heightPct}%`}}
                                                        className={`w-full rounded-t-lg transition-all duration-300 ${
                                                            isPeak
                                                                ? 'bg-gradient-to-t from-emerald-600 to-teal-400 shadow-sm group-hover:brightness-110'
                                                                : d.revenue > 0
                                                                ? 'bg-gradient-to-t from-sky-600 to-sky-400 group-hover:from-sky-500 group-hover:to-sky-300'
                                                                : 'bg-slate-100 group-hover:bg-slate-200'
                                                        }`}
                                                    />
                                                </div>
                                            )
                                        })}
                                    </div>

                                    {/* X-axis indicators */}
                                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium px-1">
                                        <span>{dailySalesData[0]?.label}</span>
                                        <span>Média Diária: R$ {(Number(summary?.revenue || 0) / Math.max(1, dailySalesData.length)).toFixed(2)}</span>
                                        <span>{dailySalesData[dailySalesData.length - 1]?.label}</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Side Panel: Category Breakdown & Store Pending Orders */}
                        <div className="space-y-4">
                            {/* Living vs Product Ratio */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                    <div className="flex items-center gap-2">
                                        <Layers className="h-4 w-4 text-indigo-600" />
                                        <h3 className="text-xs font-bold text-slate-900">
                                            Seres Vivos vs Produtos
                                        </h3>
                                    </div>
                                    <span className="text-[10px] text-slate-400">Distribuição</span>
                                </div>

                                <div className="space-y-3">
                                    {/* Progress Bar */}
                                    <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
                                        <div
                                            style={{width: `${categoryBreakdown.livingPercent}%`}}
                                            className="bg-indigo-600 transition-all duration-500"
                                            title={`Seres Vivos: ${categoryBreakdown.livingPercent.toFixed(1)}%`}
                                        />
                                        <div
                                            style={{width: `${categoryBreakdown.productPercent}%`}}
                                            className="bg-emerald-500 transition-all duration-500"
                                            title={`Produtos Secos: ${categoryBreakdown.productPercent.toFixed(1)}%`}
                                        />
                                    </div>

                                    {/* Legend items */}
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                                            <div className="flex items-center gap-1.5 text-indigo-900 font-bold text-[11px] mb-1">
                                                <Fish className="h-3.5 w-3.5 text-indigo-600" />
                                                <span>Seres Vivos</span>
                                            </div>
                                            <p className="text-sm font-black text-indigo-950 font-mono">
                                                R$ {categoryBreakdown.livingRevenue.toFixed(2)}
                                            </p>
                                            <p className="text-[10px] text-indigo-700 font-medium mt-0.5">
                                                {categoryBreakdown.livingPercent.toFixed(1)}% do faturamento
                                            </p>
                                        </div>

                                        <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                                            <div className="flex items-center gap-1.5 text-emerald-900 font-bold text-[11px] mb-1">
                                                <Package className="h-3.5 w-3.5 text-emerald-600" />
                                                <span>Produtos Secos</span>
                                            </div>
                                            <p className="text-sm font-black text-emerald-950 font-mono">
                                                R$ {categoryBreakdown.productRevenue.toFixed(2)}
                                            </p>
                                            <p className="text-[10px] text-emerald-700 font-medium mt-0.5">
                                                {categoryBreakdown.productPercent.toFixed(1)}% do faturamento
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Store Pending Orders Summary */}
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
                                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                    <div className="flex items-center gap-2">
                                        <Clock className="h-4 w-4 text-amber-600" />
                                        <h3 className="text-xs font-bold text-slate-900">
                                            Contas a Receber na Loja
                                        </h3>
                                    </div>
                                    {pendingOrders.length > 0 && (
                                        <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                                            {pendingOrders.length} pendente(s)
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xl font-black text-slate-900 font-mono">
                                            R$ {totalPendingAmount.toFixed(2)}
                                        </p>
                                        <p className="text-[11px] text-slate-400 mt-0.5">
                                            {pendingOrders.length > 0
                                                ? 'Reservas e pedidos aguardando quitação'
                                                : 'Nenhum pedido pendente na loja'}
                                        </p>
                                    </div>
                                    <span className="p-2.5 rounded-xl bg-amber-50 text-amber-700 font-bold text-xs">
                                        {pendingOrders.length}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Section: Top Products Ranking (Visual Horizontal Bar Chart vs Table) */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4 text-sky-600" />
                                    <h2 className="text-sm font-bold text-slate-900">
                                        Ranking dos Produtos Mais Vendidos
                                    </h2>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Visualização gráfica de giro por unidades ou por faturamento gerado.
                                </p>
                            </div>

                            {/* View & Sort Controls */}
                            <div className="flex flex-wrap items-center gap-2">
                                {/* 4 View Modes */}
                                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setRankingViewMode('columns')}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            rankingViewMode === 'columns'
                                                ? 'bg-white text-sky-700 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                        title="Gráfico Executivo de Colunas Verticais"
                                    >
                                        <BarChart3 className="h-3.5 w-3.5" />
                                        <span>Colunas BI</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRankingViewMode('bars')}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            rankingViewMode === 'bars'
                                                ? 'bg-white text-sky-700 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                        title="Gráfico em Barras Horizontais"
                                    >
                                        <AlignLeft className="h-3.5 w-3.5" />
                                        <span>Barras</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRankingViewMode('donut')}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            rankingViewMode === 'donut'
                                                ? 'bg-white text-sky-700 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                        title="Distribuição Categórica Donut"
                                    >
                                        <PieChart className="h-3.5 w-3.5" />
                                        <span>Donut</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRankingViewMode('table')}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            rankingViewMode === 'table'
                                                ? 'bg-white text-sky-700 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                        title="Tabela Analítica"
                                    >
                                        <Table className="h-3.5 w-3.5" />
                                        <span>Tabela</span>
                                    </button>
                                </div>

                                {/* Sort Toggle */}
                                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy('quantity')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            sortBy === 'quantity'
                                                ? 'bg-white text-sky-700 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        Por Volume (Unidades)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSortBy('revenue')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            sortBy === 'revenue'
                                                ? 'bg-white text-sky-700 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        Por Faturamento (R$)
                                    </button>
                                </div>

                                {/* Limit Selector */}
                                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                    <select
                                        value={topLimit}
                                        onChange={(e) => setTopLimit(Number(e.target.value))}
                                        className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-hidden"
                                    >
                                        <option value={5}>Top 5</option>
                                        <option value={10}>Top 10</option>
                                        <option value={20}>Top 20</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {loading ? (
                            <div className="py-12 text-center text-xs text-slate-400">
                                Carregando dados de giro...
                            </div>
                        ) : topProducts.length === 0 ? (
                            <div className="py-12 text-center text-xs text-slate-400">
                                Nenhuma venda registrada no período selecionado.
                            </div>
                        ) : rankingViewMode === 'columns' ? (
                            /* Gráfico Executivo de Colunas Verticais (BI Style) */
                            <div className="space-y-4">
                                <div className="h-64 flex items-end justify-between gap-2 sm:gap-4 pt-8 pb-2 px-2 border-b border-slate-200 relative bg-gradient-to-b from-slate-50/50 to-white rounded-xl">
                                    {/* Background Grid Lines */}
                                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20 px-2 py-3">
                                        <div className="border-b border-slate-400 border-dashed w-full" />
                                        <div className="border-b border-slate-400 border-dashed w-full" />
                                        <div className="border-b border-slate-400 border-dashed w-full" />
                                        <div className="border-b border-slate-400 border-dashed w-full" />
                                    </div>

                                    {topProducts.slice(0, topLimit).map((p, index) => {
                                        const val = sortBy === 'quantity' ? p.quantitySold : Number(p.revenue)
                                        const heightPercent = Math.min(100, Math.max(12, (val / maxRankingVal) * 100))
                                        const avgPrice = p.quantitySold > 0 ? (Number(p.revenue) / p.quantitySold).toFixed(2) : '0.00'

                                        return (
                                            <div
                                                key={p.productId}
                                                className="flex-1 flex flex-col items-center h-full justify-end group relative z-10"
                                            >
                                                {/* Floating Value on top */}
                                                <div className="mb-1 text-center">
                                                    <span className="text-[10px] font-black font-mono text-slate-800 block truncate group-hover:scale-110 transition-transform">
                                                        {sortBy === 'quantity' ? `${p.quantitySold}` : `R$${Math.round(Number(p.revenue))}`}
                                                    </span>
                                                </div>

                                                {/* The Column Bar */}
                                                <div
                                                    style={{height: `${heightPercent}%`}}
                                                    className={`w-full max-w-[48px] rounded-t-xl transition-all duration-500 shadow-xs relative group-hover:brightness-110 ${
                                                        index === 0
                                                            ? 'bg-gradient-to-t from-amber-500 to-amber-300 ring-2 ring-amber-400/40'
                                                            : index === 1
                                                            ? 'bg-gradient-to-t from-slate-500 to-slate-300'
                                                            : index === 2
                                                            ? 'bg-gradient-to-t from-amber-700 to-amber-500'
                                                            : sortBy === 'quantity'
                                                            ? 'bg-gradient-to-t from-sky-600 to-indigo-500'
                                                            : 'bg-gradient-to-t from-emerald-600 to-teal-400'
                                                    }`}
                                                >
                                                    {/* Medal/Rank badge */}
                                                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] font-black px-1.5 py-0.2 rounded-full bg-slate-900 text-white shadow-xs">
                                                        #{index + 1}
                                                    </div>
                                                </div>

                                                {/* Hover Tooltip Popup */}
                                                <div className="absolute bottom-full mb-8 hidden group-hover:flex flex-col items-center z-30 pointer-events-none">
                                                    <div className="bg-slate-950 text-white text-[11px] p-2.5 rounded-xl shadow-xl space-y-1 whitespace-nowrap min-w-[140px]">
                                                        <p className="font-bold text-sky-400 truncate max-w-[200px]">
                                                            {p.productName}
                                                        </p>
                                                        <div className="flex justify-between text-slate-300 text-[10px]">
                                                            <span>Vendas:</span>
                                                            <strong className="text-white font-mono">{p.quantitySold} un.</strong>
                                                        </div>
                                                        <div className="flex justify-between text-slate-300 text-[10px]">
                                                            <span>Faturamento:</span>
                                                            <strong className="text-emerald-400 font-mono">R$ {Number(p.revenue).toFixed(2)}</strong>
                                                        </div>
                                                        <div className="flex justify-between text-slate-300 text-[10px]">
                                                            <span>Preço Médio:</span>
                                                            <span className="font-mono">R$ {avgPrice}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Label below bar */}
                                                <div className="mt-2 text-center w-full px-0.5">
                                                    <span
                                                        title={p.productName}
                                                        className="block text-[11px] font-semibold text-slate-700 truncate max-w-full"
                                                    >
                                                        {p.productName.split(' ')[0]} {p.productName.split(' ')[1] || ''}
                                                    </span>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        ) : rankingViewMode === 'donut' ? (
                            /* Gráfico Donut de Distribuição Categórica */
                            <div className="p-6 bg-slate-50/60 rounded-2xl border border-slate-100 flex flex-col md:flex-row items-center justify-around gap-8">
                                <div className="relative flex items-center justify-center">
                                    <svg className="w-52 h-52 transform -rotate-90" viewBox="0 0 100 100">
                                        {/* Background Circle */}
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="40"
                                            stroke="#f1f5f9"
                                            strokeWidth="14"
                                            fill="transparent"
                                        />
                                        {/* Living Segment */}
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="40"
                                            stroke="#4f46e5"
                                            strokeWidth="14"
                                            fill="transparent"
                                            strokeDasharray={`${categoryDistribution.livingPercent * 2.513} 251.3`}
                                            strokeDashoffset="0"
                                            strokeLinecap="round"
                                            className="transition-all duration-700"
                                        />
                                        {/* Products Segment */}
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="40"
                                            stroke="#10b981"
                                            strokeWidth="14"
                                            fill="transparent"
                                            strokeDasharray={`${categoryDistribution.productPercent * 2.513} 251.3`}
                                            strokeDashoffset={`-${categoryDistribution.livingPercent * 2.513}`}
                                            strokeLinecap="round"
                                            className="transition-all duration-700"
                                        />
                                    </svg>
                                    <div className="absolute flex flex-col items-center justify-center text-center">
                                        <span className="text-[10px] uppercase font-bold text-slate-400">Total Faturado</span>
                                        <span className="text-base font-black text-slate-900 font-mono">
                                            R$ {categoryDistribution.totalRev.toFixed(2)}
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-4 max-w-sm w-full">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Composição de Vendas na Loja
                                    </h4>
                                    <div className="p-3.5 bg-white rounded-xl border border-indigo-100 shadow-2xs space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full bg-indigo-600" />
                                                <span className="font-bold text-slate-800">Seres Vivos (Peixes & Corais)</span>
                                            </div>
                                            <span className="font-mono font-black text-indigo-700">
                                                {categoryDistribution.livingPercent.toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono pl-5">
                                            <span>R$ {categoryDistribution.livingRev.toFixed(2)}</span>
                                            <span>{categoryDistribution.livingQty} un. vendidas</span>
                                        </div>
                                    </div>

                                    <div className="p-3.5 bg-white rounded-xl border border-emerald-100 shadow-2xs space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                                <span className="font-bold text-slate-800">Produtos Secos & Insumos</span>
                                            </div>
                                            <span className="font-mono font-black text-emerald-700">
                                                {categoryDistribution.productPercent.toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono pl-5">
                                            <span>R$ {categoryDistribution.productRev.toFixed(2)}</span>
                                            <span>{categoryDistribution.productQty} un. vendidas</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : rankingViewMode === 'bars' ? (
                            /* Visual Horizontal Bar Chart */
                            <div className="space-y-3">
                                {topProducts.map((p, index) => {
                                    const val = sortBy === 'quantity' ? p.quantitySold : Number(p.revenue)
                                    const percentWidth = Math.min(100, Math.max(8, (val / maxRankingVal) * 100))
                                    const avgPrice = p.quantitySold > 0 ? (Number(p.revenue) / p.quantitySold).toFixed(2) : '0.00'

                                    return (
                                        <div
                                            key={p.productId}
                                            className="p-3 rounded-xl bg-slate-50/60 border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all space-y-2"
                                        >
                                            <div className="flex items-center justify-between gap-3 text-xs">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <span
                                                        className={`inline-flex items-center justify-center h-6 w-6 rounded-full font-black text-xs shrink-0 ${
                                                            index === 0
                                                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                                                : index === 1
                                                                ? 'bg-slate-200 text-slate-700 border border-slate-300'
                                                                : index === 2
                                                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                                : 'bg-white text-slate-500 border border-slate-200'
                                                        }`}
                                                    >
                                                        #{index + 1}
                                                    </span>
                                                    <span className="font-bold text-slate-900 truncate">
                                                        {p.productName}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-4 shrink-0 font-mono">
                                                    <span className="text-slate-500 text-[11px]">
                                                        Méd: R$ {avgPrice}
                                                    </span>
                                                    <span className="font-black text-slate-900 text-sm">
                                                        {sortBy === 'quantity'
                                                            ? `${p.quantitySold} un.`
                                                            : `R$ ${Number(p.revenue).toFixed(2)}`}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Progress bar visual comparison */}
                                            <div className="w-full h-2.5 bg-slate-200/70 rounded-full overflow-hidden">
                                                <div
                                                    style={{width: `${percentWidth}%`}}
                                                    className={`h-full rounded-full transition-all duration-500 ${
                                                        index === 0
                                                            ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                                                            : sortBy === 'quantity'
                                                            ? 'bg-gradient-to-r from-sky-600 to-indigo-600'
                                                            : 'bg-gradient-to-r from-emerald-600 to-teal-500'
                                                    }`}
                                                />
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            /* Detailed Table Mode */
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs text-slate-600">
                                    <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-y border-slate-200/80">
                                        <tr>
                                            <th className="py-3 px-4 font-semibold text-center w-14">#</th>
                                            <th className="py-3 px-4 font-semibold">Produto / Ser-vivo</th>
                                            <th className="py-3 px-4 font-semibold text-center">Unidades Vendidas</th>
                                            <th className="py-3 px-4 font-semibold text-right">Receita Gerada</th>
                                            <th className="py-3 px-4 font-semibold text-right">Preço Médio Praticado</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {topProducts.map((p, index) => {
                                            const avgPrice =
                                                p.quantitySold > 0
                                                    ? (Number(p.revenue) / Number(p.quantitySold)).toFixed(2)
                                                    : '0.00'
                                            return (
                                                <tr key={p.productId} className="hover:bg-slate-50/80 transition-colors">
                                                    <td className="py-3 px-4 text-center">
                                                        <span
                                                            className={`inline-flex items-center justify-center h-6 w-6 rounded-full font-bold text-xs ${
                                                                index === 0
                                                                    ? 'bg-amber-100 text-amber-800'
                                                                    : index === 1
                                                                    ? 'bg-slate-200 text-slate-700'
                                                                    : index === 2
                                                                    ? 'bg-amber-50 text-amber-700'
                                                                    : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {index + 1}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 font-semibold text-slate-900">
                                                        {p.productName}
                                                    </td>
                                                    <td className="py-3 px-4 text-center">
                                                        <span className="font-bold text-slate-800 bg-sky-50 text-sky-700 px-2.5 py-0.5 rounded-full">
                                                            {p.quantitySold} un.
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                                                        R$ {Number(p.revenue || 0).toFixed(2)}
                                                    </td>
                                                    <td className="py-3 px-4 text-right text-slate-500 font-mono">
                                                        R$ {avgPrice}
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* TAB 2: CENTRAL DE ALERTAS DE ESTOQUE CRÍTICO            */}
            {/* ======================================================== */}
            {activeTab === 'stock-alerts' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                    {/* Header Banner for Stock Control */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div>
                            <div className="flex items-center gap-2 text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">
                                <AlertTriangle className="h-4 w-4" />
                                <span>Controle Preventivo de Estoque em Tempo Real</span>
                            </div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Central de Alertas de Estoque
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Monitoramento instantâneo do catálogo. O estoque reflete a posição física atual e independe de filtro de datas.
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => navigate('/settings?tab=stock-alerts')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-200 shadow-2xs"
                            >
                                <Sliders className="h-3.5 w-3.5 text-slate-600" />
                                <span>Configurar Limiares</span>
                            </button>
                        </div>
                    </div>

                    {/* Summary Cards of Stock Alerts */}
                    {/* Top KPI row of alerts */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-1">
                                <span className="text-xs font-semibold">Total em Alerta</span>
                                <AlertTriangle className="h-4 w-4 text-rose-600" />
                            </div>
                            <p className="text-2xl font-black text-rose-700">
                                {allAlertProducts.length}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                Precisam de atenção ou reposição
                            </p>
                        </div>

                        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-1">
                                <span className="text-xs font-semibold">Esgotados (Ruptura)</span>
                                <PackageX className="h-4 w-4 text-rose-600" />
                            </div>
                            <p className="text-2xl font-black text-rose-600">
                                {outOfStockProducts.length}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                Estoque zerado (0 unidades)
                            </p>
                        </div>

                        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-1">
                                <span className="text-xs font-semibold">Nível Crítico</span>
                                <AlertTriangle className="h-4 w-4 text-red-600" />
                            </div>
                            <p className="text-2xl font-black text-red-600">
                                {criticalStockProducts.length}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                Entre 1 e {stockAlertSettings.criticalStockThreshold} un. (urgente)
                            </p>
                        </div>

                        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between text-slate-500 mb-1">
                                <span className="text-xs font-semibold">Estoque Baixo</span>
                                <Package className="h-4 w-4 text-amber-500" />
                            </div>
                            <p className="text-2xl font-black text-amber-700">
                                {lowStockProducts.length}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                Entre {stockAlertSettings.criticalStockThreshold + 1} e {stockAlertSettings.lowStockThreshold} un. (atenção)
                            </p>
                        </div>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            {/* Status Filter */}
                            <button
                                type="button"
                                onClick={() => setStockAlertFilter('ALL')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    stockAlertFilter === 'ALL'
                                        ? 'bg-rose-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Todos ({allAlertProducts.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setStockAlertFilter('OUT')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    stockAlertFilter === 'OUT'
                                        ? 'bg-rose-600 text-white shadow-xs'
                                        : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                                }`}
                            >
                                Esgotados ({outOfStockProducts.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setStockAlertFilter('CRITICAL')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    stockAlertFilter === 'CRITICAL'
                                        ? 'bg-red-600 text-white shadow-xs'
                                        : 'bg-red-50 text-red-800 hover:bg-red-100'
                                }`}
                            >
                                Críticos ({criticalStockProducts.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setStockAlertFilter('LOW')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    stockAlertFilter === 'LOW'
                                        ? 'bg-amber-600 text-white shadow-xs'
                                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                }`}
                            >
                                Baixo Estoque ({lowStockProducts.length})
                            </button>

                            <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

                            {/* Type Filter */}
                            <select
                                value={stockTypeFilter}
                                onChange={(e) => setStockTypeFilter(e.target.value as 'ALL' | 'LIVING' | 'PRODUCT')}
                                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-hidden"
                            >
                                <option value="ALL">Todas Categorias</option>
                                <option value="LIVING">Seres Vivos (Peixes & Corais)</option>
                                <option value="PRODUCT">Produtos Secos & Equipamentos</option>
                            </select>

                            {/* Settings Info Badge */}
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-600">
                                <Sliders className="h-3.5 w-3.5 text-slate-400" />
                                <span>
                                    Critérios: Crítico ≤ <strong className="text-red-600">{stockAlertSettings.criticalStockThreshold} un.</strong> • Baixo ≤ <strong className="text-amber-600">{stockAlertSettings.lowStockThreshold} un.</strong>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => navigate('/settings')}
                                    className="text-[11px] font-bold text-sky-600 hover:text-sky-800 hover:underline ml-1 cursor-pointer"
                                    title="Alterar parâmetros nas Configurações da Loja"
                                >
                                    Configurar
                                </button>
                            </div>
                        </div>

                        {/* Search Input */}
                        <div className="relative w-full lg:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                value={stockSearchTerm}
                                onChange={(e) => setStockSearchTerm(e.target.value)}
                                placeholder="Buscar produto crítico..."
                                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-rose-500 focus:outline-hidden"
                            />
                        </div>
                    </div>

                    {/* Stock Alert Items Table */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                        {filteredAlertProducts.length === 0 ? (
                            <div className="py-16 text-center space-y-2">
                                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
                                <p className="text-sm font-bold text-slate-800">
                                    Nenhum produto em nível crítico com os filtros selecionados!
                                </p>
                                <p className="text-xs text-slate-400">
                                    O estoque para estes critérios está devidamente abastecido.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-200/80">
                                        <tr>
                                            <th className="py-3 px-4">Status de Alerta</th>
                                            <th className="py-3 px-4">Produto</th>
                                            <th className="py-3 px-4">Tipo</th>
                                            <th className="py-3 px-4 text-center">Estoque Atual</th>
                                            <th className="py-3 px-4 text-right">Custo / Venda</th>
                                            <th className="py-3 px-4 text-right">Ação Imediata</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredAlertProducts.map((p) => {
                                            const qty = Number(p.quantity || 0)
                                            const isOut = qty <= 0
                                            const isCritical = qty > 0 && qty <= stockAlertSettings.criticalStockThreshold
                                            return (
                                                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                                                    <td className="py-3.5 px-4">
                                                        {isOut ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                                                <PackageX className="h-3 w-3" />
                                                                Esgotado (0)
                                                            </span>
                                                        ) : isCritical ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-300">
                                                                <AlertTriangle className="h-3 w-3" />
                                                                Crítico ({qty} un.)
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                                                <Package className="h-3 w-3" />
                                                                Baixo ({qty} un.)
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <div>
                                                            <p className="font-bold text-slate-900">{p.name}</p>
                                                            {p.barcode && (
                                                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                                                    Código: {p.barcode}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                                                p.type === 'LIVING'
                                                                    ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                                                    : 'bg-slate-100 text-slate-700'
                                                            }`}
                                                        >
                                                            {p.type === 'LIVING' ? <Fish className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
                                                            {p.type === 'LIVING' ? 'Ser-vivo' : 'Produto'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-center">
                                                        <div className="inline-flex flex-col items-center">
                                                            <span className={`font-black font-mono text-sm ${isOut ? 'text-rose-600' : isCritical ? 'text-red-700' : 'text-amber-700'}`}>
                                                                {qty} un.
                                                            </span>
                                                            <div className="w-16 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                                                                    <div
                                                                        style={{
                                                                            width: isOut ? '0%' : `${Math.min(100, (qty / stockAlertSettings.lowStockThreshold) * 100)}%`
                                                                        }}
                                                                        className={`h-full ${isOut ? 'bg-transparent' : isCritical ? 'bg-red-500' : 'bg-amber-500'}`}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </td>
                                                    <td className="py-3.5 px-4 text-right font-mono">
                                                        <p className="font-bold text-slate-900">
                                                            R$ {Number(p.salePrice || 0).toFixed(2)}
                                                        </p>
                                                        <p className="text-[10px] text-slate-400">
                                                            Custo: R$ {Number(p.costPrice || 0).toFixed(2)}
                                                        </p>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => setReplenishModalProduct(p)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                                                        >
                                                            <PackagePlus className="h-3.5 w-3.5" />
                                                            <span>Repor Estoque</span>
                                                        </button>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* TAB 3: AMORTIZADOR DE PERDAS BIOLÓGICAS (COMPENSAÇÃO)     */}
            {/* ======================================================== */}
            {activeTab === 'loss-dilution' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                    {/* Period Controls with Brazilian Date Format for simulation baseline */}
                    <DateRangeSelectorBar
                        startDate={startDate}
                        endDate={endDate}
                        preset={preset}
                        onPresetChange={handlePresetChange}
                        onStartDateChange={setStartDate}
                        onEndDateChange={setEndDate}
                        onRefresh={fetchData}
                        title="Base de Vendas para Projeção"
                    />

                    {/* Active Dilution Batches Card */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-sky-50 text-sky-700 rounded-xl">
                                    <History className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900">
                                        Lotes de Amortização em Andamento & Decisão de Preços
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Acompanhe os prazos de diluição de prejuízos. Ao expirar ou atingir o prazo, decida se reverte aos valores antigos ou mantém os preços.
                                    </p>
                                </div>
                            </div>
                            {activeBatches.length > 0 && (
                                <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full">
                                    {activeBatches.filter((b) => b.status === 'ACTIVE').length} ativo(s) • {activeBatches.length} total
                                </span>
                            )}
                        </div>

                        {activeBatches.length === 0 ? (
                            <div className="py-6 text-center text-xs text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                                Nenhum lote de amortização registrado no momento. Use o simulador abaixo para calcular e aplicar uma diluição.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {activeBatches.map((batch) => {
                                    const progress = getBatchProgress(batch)
                                    const isExpanded = expandedBatchIds.includes(batch.id)

                                    return (
                                        <div
                                            key={batch.id}
                                            className={`rounded-xl border p-4 transition-all ${
                                                batch.status === 'ACTIVE'
                                                    ? progress.isExpired
                                                        ? 'bg-amber-50/60 border-amber-300'
                                                        : 'bg-white border-slate-200'
                                                    : 'bg-slate-50/70 border-slate-200 opacity-80'
                                            }`}
                                        >
                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-bold text-sm text-slate-900">
                                                            {batch.description}
                                                        </h4>
                                                        {batch.status === 'ACTIVE' ? (
                                                            progress.isExpired ? (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900 animate-pulse">
                                                                    <AlertTriangle className="h-3 w-3" />
                                                                    Prazo Concluído ({batch.recoveryDays} dias)
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                                                                    <Clock className="h-3 w-3" />
                                                                    Em Amortização ({progress.remainingDays} dias restantes)
                                                                </span>
                                                            )
                                                        ) : batch.status === 'REVERTED' ? (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                                                                <RotateCcw className="h-3 w-3" />
                                                                Preços Revertidos
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                                                <Check className="h-3 w-3" />
                                                                Novos Preços Mantidos
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-500">
                                                        Prejuízo alvo: <strong className="text-slate-900 font-mono">R$ {Number(batch.totalTargetLoss || 0).toFixed(2)}</strong> • Início: {new Date(batch.startDate + 'T00:00:00').toLocaleDateString('pt-BR')} • Término: {new Date(batch.endDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                                                    </p>
                                                </div>

                                                {/* Actions */}
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {batch.status === 'ACTIVE' && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                disabled={applyingChanges}
                                                                onClick={() => handleRevertBatch(batch)}
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                                                                title="Voltar os preços dos produtos para o valor original antes do aumento"
                                                            >
                                                                <RotateCcw className="h-3.5 w-3.5" />
                                                                <span>Reverter Preços Originais</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleMaintainBatch(batch)}
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer shadow-xs"
                                                                title="Confirmar e manter os novos preços aumentados como padrão definitivo"
                                                            >
                                                                <Check className="h-3.5 w-3.5" />
                                                                <span>Manter Novos Preços</span>
                                                            </button>
                                                        </>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedBatchIds((prev) =>
                                                                prev.includes(batch.id)
                                                                    ? prev.filter((id) => id !== batch.id)
                                                                    : [...prev, batch.id]
                                                            )
                                                        }
                                                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                                                        title="Ver produtos deste lote"
                                                    >
                                                        {isExpanded ? (
                                                            <ChevronUp className="h-4 w-4" />
                                                        ) : (
                                                            <ChevronDown className="h-4 w-4" />
                                                        )}
                                                    </button>
                                                    {batch.status !== 'ACTIVE' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteBatchRecord(batch.id)}
                                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                            title="Excluir do histórico"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Progress Bar for Active Batches */}
                                            {batch.status === 'ACTIVE' && (
                                                <div className="mt-3 space-y-1">
                                                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                                                        <span>
                                                            Progresso do Prazo: {progress.elapsedDays} de {batch.recoveryDays} dias decorridos ({progress.progressPercent}%)
                                                        </span>
                                                        <span className="font-semibold text-slate-700">
                                                            {progress.remainingDays} dias restantes
                                                        </span>
                                                    </div>
                                                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                                        <div
                                                            className={`h-full transition-all ${
                                                                progress.isExpired ? 'bg-amber-500' : 'bg-sky-500'
                                                            }`}
                                                            style={{width: `${progress.progressPercent}%`}}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* Collapsible Products Details */}
                                            {isExpanded && batch.products && batch.products.length > 0 && (
                                                <div className="mt-3 pt-3 border-t border-slate-200/80">
                                                    <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                                                        Produtos com aumento aplicado ({batch.products.length}):
                                                    </p>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                                        {batch.products.map((p) => (
                                                            <div
                                                                key={p.productId}
                                                                className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs space-y-0.5"
                                                            >
                                                                <p className="font-bold text-slate-900 truncate">
                                                                    {p.productName}
                                                                </p>
                                                                <div className="flex items-center justify-between font-mono text-[11px]">
                                                                    <span className="text-slate-500">
                                                                        Original: R$ {p.originalPrice.toFixed(2)}
                                                                    </span>
                                                                    <span className="text-emerald-700 font-bold">
                                                                        → R$ {p.appliedPrice.toFixed(2)} (+R$ {(p.appliedPrice - p.originalPrice).toFixed(2)})
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>

                    <div className="bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 rounded-2xl p-6 text-white border border-sky-800/50 shadow-md">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
                            <div>
                                <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-wider mb-1">
                                    <Calculator className="h-4 w-4" />
                                    <span>Compensação Inteligente de Perdas Biológicas</span>
                                </div>
                                <h2 className="text-lg font-bold">
                                    Simulador de Amortização de Perdas no Giro
                                </h2>
                                <p className="text-xs text-slate-300 mt-0.5 max-w-2xl">
                                    Se um peixe ou coral morrer, defina o valor e prazo: o sistema projeta o aumento de poucos centavos nos itens mais vendidos para diluir o prejuízo.
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="text-[11px] bg-sky-500/20 text-sky-300 border border-sky-400/30 px-3 py-1 rounded-full font-semibold">
                                    Algoritmo Proporcional
                                </span>
                            </div>
                        </div>

                        {/* Origin of Loss Mode Selector */}
                        <div className="mb-4 bg-white/5 p-3 rounded-xl border border-white/10 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-sky-300">
                                    Origem das Perdas para Diluição:
                                </span>
                                <div className="inline-flex bg-slate-800 p-0.5 rounded-lg border border-slate-700">
                                    <button
                                        type="button"
                                        onClick={() => setLossInputMode('registered')}
                                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                            lossInputMode === 'registered'
                                                ? 'bg-sky-500 text-slate-950 shadow-xs'
                                                : 'text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        <PackageX className="h-3.5 w-3.5" />
                                        <span>Selecionar Perdas Registradas ({registeredLosses.length})</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setLossInputMode('manual')
                                            setSelectedLossIds([])
                                        }}
                                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                            lossInputMode === 'manual'
                                                ? 'bg-sky-500 text-slate-950 shadow-xs'
                                                : 'text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        <Calculator className="h-3.5 w-3.5" />
                                        <span>Entrada Manual Avulsa</span>
                                    </button>
                                </div>
                            </div>

                            {/* Registered Losses Multi-Select Autocomplete/List */}
                            {lossInputMode === 'registered' && (
                                <div className="space-y-2 pt-2 border-t border-white/10">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div className="relative flex-1">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                type="text"
                                                value={lossSearchTerm}
                                                onChange={(e) => setLossSearchTerm(e.target.value)}
                                                placeholder="Filtrar por produto ou motivo (ex: Ictio, Frogspawn, Calibração)..."
                                                className="w-full pl-9 pr-3 py-1.5 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-hidden"
                                            />
                                        </div>
                                        {selectedLossIds.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedLossIds([])
                                                    setLossAmount('')
                                                    setLossDescription('')
                                                }}
                                                className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer shrink-0"
                                            >
                                                Limpar Seleção ({selectedLossIds.length})
                                            </button>
                                        )}
                                    </div>

                                    {filteredRegisteredLosses.length === 0 ? (
                                        <div className="py-4 text-center text-xs text-slate-400 bg-slate-800/40 rounded-lg border border-slate-700/60">
                                            {registeredLosses.length === 0
                                                ? 'Nenhuma baixa/morte registrada no estoque ainda. Registre no catálogo ou use a "Entrada Manual Avulsa".'
                                                : 'Nenhuma perda encontrada com o termo pesquisado.'}
                                        </div>
                                    ) : (
                                        <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                                            {filteredRegisteredLosses.map((loss) => {
                                                const isSelected = selectedLossIds.includes(loss.id)
                                                const cost = Number(loss.totalCostPrice) || Number(loss.unitCostPrice) * (loss.quantity || 1)
                                                const dateStr = loss.createdAt
                                                    ? new Date(loss.createdAt).toLocaleDateString('pt-BR')
                                                    : 'Data recente'

                                                return (
                                                    <div
                                                        key={loss.id}
                                                        onClick={() => handleToggleRegisteredLoss(loss)}
                                                        className={`flex items-center justify-between gap-3 p-2 rounded-lg border text-xs cursor-pointer transition-all ${
                                                            isSelected
                                                                ? 'bg-sky-900/60 border-sky-400/80 text-white shadow-xs'
                                                                : 'bg-slate-800/50 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                            {isSelected ? (
                                                                <CheckSquare className="h-4 w-4 text-sky-400 shrink-0" />
                                                            ) : (
                                                                <Square className="h-4 w-4 text-slate-500 shrink-0" />
                                                            )}
                                                            <div className="truncate">
                                                                <p className="font-bold truncate text-white">
                                                                    {loss.productName}
                                                                </p>
                                                                <p className="text-[10px] text-slate-400">
                                                                    {loss.quantity} un. • Motivo: <span className="text-slate-300">{loss.reason || 'Baixa operacional'}</span> • {dateStr}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="text-right shrink-0 font-mono">
                                                            <p className="font-bold text-sky-300">
                                                                R$ {cost.toFixed(2)}
                                                            </p>
                                                            <p className="text-[10px] text-slate-400">
                                                                Custo real
                                                            </p>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {selectedLossIds.length > 0 && (
                                        <div className="flex items-center justify-between text-xs bg-sky-950/80 border border-sky-600/40 p-2 rounded-lg text-sky-200">
                                            <span>
                                                <strong>{selectedLossIds.length}</strong> perda(s) selecionada(s)
                                            </span>
                                            <span className="font-mono font-bold text-white">
                                                Custo total acumulado: R$ {lossAmount}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Simulation Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-white/5 rounded-xl border border-white/10 backdrop-blur-xs">
                            <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Item Perdido (Descrição)
                                </label>
                                <input
                                    type="text"
                                    value={lossDescription}
                                    onChange={(e) => setLossDescription(e.target.value)}
                                    placeholder="Ex: Coral Frogspawn 3 bocas"
                                    className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-hidden"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Valor do Prejuízo a Diluir (R$) *
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono font-bold">
                                        R$
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={lossAmount}
                                        onChange={(e) => setLossAmount(e.target.value)}
                                        placeholder="0,00"
                                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 font-mono font-bold focus:border-sky-400 focus:outline-hidden"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Prazo de Recuperação (Dias) *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={recoveryDays}
                                    onChange={(e) => setRecoveryDays(e.target.value)}
                                    placeholder="30"
                                    className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 font-mono font-bold focus:border-sky-400 focus:outline-hidden"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Quantidade de Itens de Giro
                                </label>
                                <select
                                    value={dilutionProductsCount}
                                    onChange={(e) => setDilutionProductsCount(Number(e.target.value))}
                                    className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white focus:border-sky-400 focus:outline-hidden"
                                >
                                    <option value={3}>Top 3 Mais Vendidos</option>
                                    <option value={5}>Top 5 Mais Vendidos</option>
                                    <option value={10}>Top 10 Mais Vendidos</option>
                                    <option value={15}>Top 15 Mais Vendidos</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Categoria Alvo
                                </label>
                                <select
                                    value={dilutionCategory}
                                    onChange={(e) => setDilutionCategory(e.target.value as 'ALL' | 'PRODUCT' | 'LIVING')}
                                    className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white focus:border-sky-400 focus:outline-hidden"
                                >
                                    <option value="ALL">Todos os Produtos (Secos e Seres Vivos)</option>
                                    <option value="PRODUCT">Apenas Produtos Secos (Equipamentos/Rações)</option>
                                    <option value="LIVING">Apenas Seres Vivos (Peixes/Corais)</option>
                                </select>
                            </div>

                            <div className="flex items-end">
                                <button
                                    type="button"
                                    disabled={simulating || !lossAmount || Number(lossAmount) <= 0}
                                    onClick={handleSimulateDilution}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg transition-all shadow-md disabled:opacity-50 cursor-pointer"
                                >
                                    <Sparkles className="h-4 w-4" />
                                    <span>{simulating ? 'Calculando...' : 'Calcular Diluição Proporcional'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Simulation Results Table */}
                        {simulationResults && (
                            <div className="mt-6 space-y-4 animate-in fade-in">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-700">
                                    <div>
                                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                            <span>Projeção de Repasse Proporcional no Giro</span>
                                            <span className="text-[11px] font-normal text-slate-400">
                                                (Prazo: {recoveryDays} dias)
                                            </span>
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Aumento proporcional baseado no faturamento projetado de cada item. Desmarque itens que não deseja alterar.
                                        </p>
                                    </div>

                                    {/* Rounding Step Selector */}
                                    <div className="flex items-center gap-1.5 text-xs text-slate-300">
                                        <span className="text-[11px] text-slate-400">Arredondamento:</span>
                                        <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                                            <button
                                                type="button"
                                                onClick={() => handleRoundingChange('5cents')}
                                                className={`px-2 py-1 text-[11px] rounded-md font-semibold transition-all cursor-pointer ${
                                                    roundingStep === '5cents'
                                                        ? 'bg-sky-500 text-slate-950 font-bold'
                                                        : 'text-slate-300 hover:text-white'
                                                }`}
                                            >
                                                5 em 5 centavos
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleRoundingChange('10cents')}
                                                className={`px-2 py-1 text-[11px] rounded-md font-semibold transition-all cursor-pointer ${
                                                    roundingStep === '10cents'
                                                        ? 'bg-sky-500 text-slate-950 font-bold'
                                                        : 'text-slate-300 hover:text-white'
                                                }`}
                                            >
                                                10 em 10 centavos
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleRoundingChange('none')}
                                                className={`px-2 py-1 text-[11px] rounded-md font-semibold transition-all cursor-pointer ${
                                                    roundingStep === 'none'
                                                        ? 'bg-sky-500 text-slate-950 font-bold'
                                                        : 'text-slate-300 hover:text-white'
                                                }`}
                                            >
                                                Exato
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-700">
                                            <tr>
                                                <th className="py-2.5 px-3 text-center w-12">Ativo</th>
                                                <th className="py-2.5 px-3">Produto Selecionado</th>
                                                <th className="py-2.5 px-3 text-center">Tipo</th>
                                                <th className="py-2.5 px-3 text-right">Preço Atual</th>
                                                <th className="py-2.5 px-3 text-center">Giro Estimado</th>
                                                <th className="py-2.5 px-3 text-right">Aumento Sugerido</th>
                                                <th className="py-2.5 px-3 text-right">Novo Preço</th>
                                                <th className="py-2.5 px-3 text-right">Amortização</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800 text-slate-200">
                                            {simulationResults.map((item) => (
                                                <tr
                                                    key={item.productId}
                                                    className={`hover:bg-white/5 transition-colors ${
                                                        !item.enabled ? 'opacity-40' : ''
                                                    }`}
                                                >
                                                    <td className="py-3 px-3 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleItem(item.productId)}
                                                            className="text-sky-400 hover:text-sky-300 cursor-pointer"
                                                        >
                                                            {item.enabled ? (
                                                                <CheckSquare className="h-4 w-4" />
                                                            ) : (
                                                                <Square className="h-4 w-4 text-slate-500" />
                                                            )}
                                                        </button>
                                                    </td>
                                                    <td className="py-3 px-3 font-semibold text-white">
                                                        {item.productName}
                                                    </td>
                                                    <td className="py-3 px-3 text-center">
                                                        <span
                                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                                item.productType === 'LIVING'
                                                                    ? 'bg-sky-500/20 text-sky-300'
                                                                    : 'bg-indigo-500/20 text-indigo-300'
                                                            }`}
                                                        >
                                                            {item.productType === 'LIVING' ? 'Ser-vivo' : 'Produto'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-3 text-right font-mono">
                                                        R$ {item.currentPrice.toFixed(2)}
                                                    </td>
                                                    <td className="py-3 px-3 text-center font-mono text-slate-300">
                                                        {item.projectedSales} un.
                                                    </td>
                                                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400">
                                                        + R$ {item.suggestedIncrease.toFixed(2)}{' '}
                                                        <span className="text-[10px] font-normal text-slate-400">
                                                            ({item.suggestedPercent.toFixed(1)}%)
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-3 text-right font-mono font-bold text-white bg-white/5 rounded-lg">
                                                        R$ {item.newPrice.toFixed(2)}
                                                    </td>
                                                    <td className="py-3 px-3 text-right font-mono text-sky-300 font-semibold">
                                                        R$ {item.totalAmortized.toFixed(2)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Action buttons and info */}
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-700">
                                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                        <Info className="h-4 w-4 text-sky-400 shrink-0" />
                                        <span>
                                            Ao aplicar, os preços de venda dos {simulationResults.filter((i) => i.enabled).length} produtos marcados serão atualizados no catálogo.
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setSimulationResults(null)}
                                            className="px-3 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                                        >
                                            Descartar
                                        </button>
                                        <button
                                            type="button"
                                            disabled={applyingChanges || simulationResults.filter((i) => i.enabled).length === 0}
                                            onClick={handleApplyIncreases}
                                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-md"
                                        >
                                            <ArrowUpRight className="h-4 w-4" />
                                            <span>
                                                {applyingChanges
                                                    ? 'Aplicando Ajustes...'
                                                    : `Aplicar Aumentos (${simulationResults.filter((i) => i.enabled).length} itens)`}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {applySuccessMessage && (
                            <div className="mt-4 p-3 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 rounded-xl text-xs flex items-center gap-2 font-medium">
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                <span>{applySuccessMessage}</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Quick Replenishment Modal */}
            {replenishModalProduct && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
                    <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                                <PackagePlus className="h-5 w-5 text-sky-600" />
                                <div>
                                    <h3 className="font-bold text-sm text-slate-900">
                                        Repor Estoque de Emergência
                                    </h3>
                                    <p className="text-[11px] text-slate-500">
                                        Entrada de nova remessa para sanar estoque crítico
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReplenishModalProduct(null)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <ReplenishmentForm
                            initialProduct={replenishModalProduct}
                            onSuccess={() => {
                                setReplenishModalProduct(null)
                                fetchData()
                                toast.success('Estoque reposto com sucesso!', 'Reposição Concluída')
                            }}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

export default Dashboard