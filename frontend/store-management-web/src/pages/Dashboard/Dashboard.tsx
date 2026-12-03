import {useEffect, useState, useCallback, useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {
    BarChart3,
    AlertTriangle,
    Calculator,
    ShieldAlert,
    PackagePlus,
    X
} from 'lucide-react'
import {getDashboardSummary, getTopProducts} from '../../services/dashboardService'
import {createStockEntry, getProduct, getProducts, getStockLosses} from '../../services/productService'
import {getOrders} from '../../services/orderService'
import {useAuth} from '../../contexts/AuthContext'
import {getStockAlertSettings, fetchStockAlertSettings, type StockAlertSettings} from '../../services/settingsService'
import type {DashboardSummary, ProductSalesRanking, Product, StockLossResponse} from '../../types/product'
import type {OrderResponse} from '../../types/order'
import {matchesSearch} from '../../utils/searchUtils'
import {useToast} from '../../contexts/ToastContext'
import ReplenishmentForm from '../Products/ReplenishmentForm'
import {toLocalISODate} from './components/DateRangeSelectorBar'
import {DashboardOverviewTab} from './components/DashboardOverviewTab'
import {DashboardStockAlertsTab} from './components/DashboardStockAlertsTab'
import {
    DashboardLossDilutionTab,
    type ActiveAmortizationBatch,
    type ActiveAmortizationProduct,
    type DilutionItem
} from './components/DashboardLossDilutionTab'

export type DashboardTab = 'overview' | 'stock-alerts' | 'loss-dilution'

export function Dashboard() {
    const {toast} = useToast()
    const {operator} = useAuth()
    const navigate = useNavigate()

    // Dashboard main tab state
    const [activeTab, setActiveTab] = useState<DashboardTab>('overview')

    // Date filter state (default: last 30 days)
    const [preset, setPreset] = useState<'7' | '30' | 'month' | '90'>('30')
    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setDate(d.getDate() - 30)
        return toLocalISODate(d)
    })
    const [endDate, setEndDate] = useState(() => toLocalISODate(new Date()))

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
    const [, setError] = useState<string | null>(null)
    const [hoveredDay, setHoveredDay] = useState<{
        date: string
        label: string
        revenue: number
        ordersCount: number
    } | null>(null)

    // Stock Alerts Filter & Threshold State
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
        const end = toLocalISODate(today)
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

        setStartDate(toLocalISODate(start))
        setEndDate(end)
    }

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
                const dateStr = toLocalISODate(curr)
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

        paidOrders.forEach((o) => {
            const dateStr = o.createdAt.split('T')[0]
            const existing = dayMap.get(dateStr)
            const rev = Number(o.totalPrice || 0)
            if (existing) {
                existing.revenue += rev
                existing.ordersCount += 1
            } else {
                const d = new Date(dateStr + 'T00:00:00')
                const dayMonth = d.toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'})
                dayMap.set(dateStr, {
                    date: dateStr,
                    label: dayMonth,
                    revenue: rev,
                    ordersCount: 1
                })
            }
        })

        return Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date))
    }, [allOrders, startDate, endDate])

    const maxDailyRevenue = useMemo(() => {
        if (dailySalesData.length === 0) return 1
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
            const items = order.items || []
            const orderGross = items.reduce(
                (acc, it) => acc + Number(it.subtotal || it.quantity * it.unitPrice || 0),
                0
            )
            const orderNet = Number(order.totalPrice ?? orderGross)
            const netRatio = orderGross > 0 ? orderNet / orderGross : 1

            for (const item of items) {
                const prod = prodMap.get(item.productId)
                const itemGross = Number(item.subtotal || item.quantity * item.unitPrice || 0)
                const itemNet = itemGross * netRatio
                if (prod?.type === 'LIVING') {
                    livingRev += itemNet
                } else {
                    prodRev += itemNet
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

    // Stock Alert Lists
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

    const maxRankingVal = useMemo(() => {
        if (!topProducts || topProducts.length === 0) return 1
        return Math.max(
            1,
            ...topProducts.map((p) => (sortBy === 'quantity' ? Number(p.quantitySold) : Number(p.revenue)))
        )
    }, [topProducts, sortBy])

    // Loss Dilution calculations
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
                        dilutionCategory === 'LIVING' ? 'Ser-vivo' : 'Produto'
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

            const todayStr = toLocalISODate(new Date())
            const endObj = new Date()
            endObj.setDate(endObj.getDate() + Number(recoveryDays || 30))
            const endStr = toLocalISODate(endObj)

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
        const start = new Date(
            batch.startDate.includes('T') ? batch.startDate : `${batch.startDate}T00:00:00`
        ).getTime()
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

        const prodMap = new Map<number, Product>(allProducts.map((p) => [p.id, p]))

        allOrders.forEach((o) => {
            if (o.status !== 'PAID' || !o.createdAt || !o.items) return
            const datePart = o.createdAt.split('T')[0]
            if (datePart < startDate || datePart > endDate) return

            const orderGross = o.items.reduce(
                (acc, it) => acc + Number(it.subtotal || it.unitPrice * it.quantity || 0),
                0
            )
            const orderNet = Number(o.totalPrice ?? orderGross)
            const netRatio = orderGross > 0 ? orderNet / orderGross : 1

            o.items.forEach((item) => {
                const prod = prodMap.get(item.productId)
                const itemGross = Number(item.subtotal || item.unitPrice * item.quantity || 0)
                const rev = itemGross * netRatio
                if (prod?.type === 'LIVING') {
                    livingRev += rev
                    livingQty += item.quantity
                } else {
                    productRev += rev
                    productQty += item.quantity
                }
            })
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
    }, [allOrders, allProducts, startDate, endDate])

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
                        <span>Painel Gerencial Bamba Aqua • {operator?.name || 'Admin'}</span>
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Centro de Gestão & Indicadores
                    </h1>
                    <p className="text-slate-400 text-xs mt-1">
                        Acompanhe faturamento, gráficos de giro, contas a receber, alertas de estoque e compensação inteligente.
                    </p>
                </div>
            </div>

            {/* Dashboard Navigation Tabs */}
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
                                    : 'bg-indigo-100 text-indigo-700'
                            }`}
                        >
                            {activeBatches.length} lote(s)
                        </span>
                    ) : null}
                </button>
            </div>

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
                <DashboardOverviewTab
                    startDate={startDate}
                    endDate={endDate}
                    preset={preset}
                    onPresetChange={handlePresetChange}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onRefresh={fetchData}
                    summary={summary}
                    paidOrdersInPeriodCount={paidOrdersInPeriodCount}
                    averageTicket={averageTicket}
                    totalPendingAmount={totalPendingAmount}
                    pendingOrders={pendingOrders}
                    lossStats={lossStats}
                    dailySalesData={dailySalesData}
                    maxDailyRevenue={maxDailyRevenue}
                    peakDay={peakDay}
                    hoveredDay={hoveredDay}
                    setHoveredDay={setHoveredDay}
                    categoryBreakdown={categoryBreakdown}
                    categoryDistribution={categoryDistribution}
                    topProducts={topProducts}
                    loading={loading}
                    topLimit={topLimit}
                    setTopLimit={setTopLimit}
                    sortBy={sortBy}
                    setSortBy={setSortBy}
                    rankingViewMode={rankingViewMode}
                    setRankingViewMode={setRankingViewMode}
                    maxRankingVal={maxRankingVal}
                />
            )}

            {/* TAB 2: STOCK ALERTS */}
            {activeTab === 'stock-alerts' && (
                <DashboardStockAlertsTab
                    allAlertProducts={allAlertProducts}
                    outOfStockProducts={outOfStockProducts}
                    criticalStockProducts={criticalStockProducts}
                    lowStockProducts={lowStockProducts}
                    filteredAlertProducts={filteredAlertProducts}
                    stockAlertSettings={stockAlertSettings}
                    stockAlertFilter={stockAlertFilter}
                    setStockAlertFilter={setStockAlertFilter}
                    stockTypeFilter={stockTypeFilter}
                    setStockTypeFilter={setStockTypeFilter}
                    stockSearchTerm={stockSearchTerm}
                    setStockSearchTerm={setStockSearchTerm}
                    onReplenishProduct={setReplenishModalProduct}
                    onNavigateSettings={() => navigate('/settings?tab=stock-alerts')}
                />
            )}

            {/* TAB 3: LOSS DILUTION */}
            {activeTab === 'loss-dilution' && (
                <DashboardLossDilutionTab
                    startDate={startDate}
                    endDate={endDate}
                    preset={preset}
                    onPresetChange={handlePresetChange}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onRefresh={fetchData}
                    activeBatches={activeBatches}
                    expandedBatchIds={expandedBatchIds}
                    setExpandedBatchIds={setExpandedBatchIds}
                    applyingChanges={applyingChanges}
                    handleRevertBatch={handleRevertBatch}
                    handleMaintainBatch={handleMaintainBatch}
                    handleDeleteBatchRecord={handleDeleteBatchRecord}
                    getBatchProgress={getBatchProgress}
                    lossInputMode={lossInputMode}
                    setLossInputMode={setLossInputMode}
                    registeredLosses={registeredLosses}
                    selectedLossIds={selectedLossIds}
                    setSelectedLossIds={setSelectedLossIds}
                    lossSearchTerm={lossSearchTerm}
                    setLossSearchTerm={setLossSearchTerm}
                    filteredRegisteredLosses={filteredRegisteredLosses}
                    handleToggleRegisteredLoss={handleToggleRegisteredLoss}
                    lossDescription={lossDescription}
                    setLossDescription={setLossDescription}
                    lossAmount={lossAmount}
                    setLossAmount={setLossAmount}
                    recoveryDays={recoveryDays}
                    setRecoveryDays={setRecoveryDays}
                    dilutionProductsCount={dilutionProductsCount}
                    setDilutionProductsCount={setDilutionProductsCount}
                    dilutionCategory={dilutionCategory}
                    setDilutionCategory={setDilutionCategory}
                    simulating={simulating}
                    handleSimulateDilution={handleSimulateDilution}
                    simulationResults={simulationResults}
                    setSimulationResults={setSimulationResults}
                    roundingStep={roundingStep}
                    handleRoundingChange={handleRoundingChange}
                    handleToggleItem={handleToggleItem}
                    handleApplyIncreases={handleApplyIncreases}
                    applySuccessMessage={applySuccessMessage}
                />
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
                                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <ReplenishmentForm
                            initialProduct={replenishModalProduct}
                            onSuccess={() => {
                                setReplenishModalProduct(null)
                                fetchData()
                                toast.success(`Estoque de "${replenishModalProduct.name}" atualizado com sucesso!`, 'Reposição Concluída')
                            }}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

export default Dashboard
