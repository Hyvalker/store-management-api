import {
    DollarSign,
    TrendingUp,
    Receipt,
    Clock,
    AlertTriangle,
    Calendar,
    Flame,
    Layers,
    Fish,
    Package,
    BarChart3,
    AlignLeft,
    PieChart,
    Table
} from 'lucide-react'
import type {DashboardSummary, ProductSalesRanking} from '../../../types/product'
import type {OrderResponse} from '../../../types/order'
import {toBRDate, DateRangeSelectorBar} from './DateRangeSelectorBar'

interface DailySaleData {
    date: string
    label: string
    revenue: number
    ordersCount: number
}

interface CategoryBreakdown {
    livingRevenue: number
    productRevenue: number
    livingPercent: number
    productPercent: number
}

interface CategoryDistribution {
    livingRev: number
    livingQty: number
    productRev: number
    productQty: number
    totalRev: number
    livingPercent: number
    productPercent: number
}

interface LossStats {
    cost: number
    salesVal: number
    count: number
    reasonsList: [string, {count: number; totalCost: number}][]
}

interface DashboardOverviewTabProps {
    startDate: string
    endDate: string
    preset: '7' | '30' | 'month' | '90'
    onPresetChange: (p: '7' | '30' | 'month' | '90') => void
    onStartDateChange: (iso: string) => void
    onEndDateChange: (iso: string) => void
    onRefresh: () => void
    summary: DashboardSummary | null
    paidOrdersInPeriodCount: number
    averageTicket: number
    totalPendingAmount: number
    pendingOrders: OrderResponse[]
    lossStats: LossStats
    dailySalesData: DailySaleData[]
    maxDailyRevenue: number
    peakDay: DailySaleData | null
    hoveredDay: DailySaleData | null
    setHoveredDay: (day: DailySaleData | null) => void
    categoryBreakdown: CategoryBreakdown
    categoryDistribution: CategoryDistribution
    topProducts: ProductSalesRanking[]
    loading: boolean
    topLimit: number
    setTopLimit: (lim: number) => void
    sortBy: 'quantity' | 'revenue'
    setSortBy: (sort: 'quantity' | 'revenue') => void
    rankingViewMode: 'columns' | 'bars' | 'donut' | 'table'
    setRankingViewMode: (mode: 'columns' | 'bars' | 'donut' | 'table') => void
    maxRankingVal: number
}

export function DashboardOverviewTab({
    startDate,
    endDate,
    preset,
    onPresetChange,
    onStartDateChange,
    onEndDateChange,
    onRefresh,
    summary,
    paidOrdersInPeriodCount,
    averageTicket,
    totalPendingAmount,
    pendingOrders,
    lossStats,
    dailySalesData,
    maxDailyRevenue,
    peakDay,
    hoveredDay,
    setHoveredDay,
    categoryBreakdown,
    categoryDistribution,
    topProducts,
    loading,
    topLimit,
    setTopLimit,
    sortBy,
    setSortBy,
    rankingViewMode,
    setRankingViewMode,
    maxRankingVal,
}: DashboardOverviewTabProps) {
    return (
        <div className="space-y-6 animate-in fade-in duration-150">
            {/* Period Controls with Brazilian Date Format */}
            <DateRangeSelectorBar
                startDate={startDate}
                endDate={endDate}
                preset={preset}
                onPresetChange={onPresetChange}
                onStartDateChange={onStartDateChange}
                onEndDateChange={onEndDateChange}
                onRefresh={onRefresh}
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
                                    title={`Produtos: ${categoryBreakdown.productPercent.toFixed(1)}%`}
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
                                        <span>Produtos</span>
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

            {/* Bottom Section: Top Products Ranking */}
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
                                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-900 text-white shadow-xs">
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
                                <circle
                                    cx="50"
                                    cy="50"
                                    r="40"
                                    stroke="#f1f5f9"
                                    strokeWidth="14"
                                    fill="transparent"
                                />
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
                                        <span className="font-bold text-slate-800">Produtos & Insumos</span>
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
    )
}
export default DashboardOverviewTab
