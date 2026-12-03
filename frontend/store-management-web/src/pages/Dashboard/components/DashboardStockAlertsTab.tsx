import {
    AlertTriangle,
    Sliders,
    PackageX,
    Package,
    Search,
    CheckCircle2,
    Fish,
    Layers,
    PackagePlus
} from 'lucide-react'
import type {Product} from '../../../types/product'
import type {StockAlertSettings} from '../../../services/settingsService'

interface DashboardStockAlertsTabProps {
    allAlertProducts: Product[]
    outOfStockProducts: Product[]
    criticalStockProducts: Product[]
    lowStockProducts: Product[]
    filteredAlertProducts: Product[]
    stockAlertSettings: StockAlertSettings
    stockAlertFilter: 'ALL' | 'OUT' | 'CRITICAL' | 'LOW'
    setStockAlertFilter: (filter: 'ALL' | 'OUT' | 'CRITICAL' | 'LOW') => void
    stockTypeFilter: 'ALL' | 'LIVING' | 'PRODUCT'
    setStockTypeFilter: (type: 'ALL' | 'LIVING' | 'PRODUCT') => void
    stockSearchTerm: string
    setStockSearchTerm: (term: string) => void
    onReplenishProduct: (product: Product) => void
    onNavigateSettings: () => void
}

export function DashboardStockAlertsTab({
    allAlertProducts,
    outOfStockProducts,
    criticalStockProducts,
    lowStockProducts,
    filteredAlertProducts,
    stockAlertSettings,
    stockAlertFilter,
    setStockAlertFilter,
    stockTypeFilter,
    setStockTypeFilter,
    stockSearchTerm,
    setStockSearchTerm,
    onReplenishProduct,
    onNavigateSettings,
}: DashboardStockAlertsTabProps) {
    return (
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
                        onClick={onNavigateSettings}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-200 shadow-2xs"
                    >
                        <Sliders className="h-3.5 w-3.5 text-slate-600" />
                        <span>Configurar Limiares</span>
                    </button>
                </div>
            </div>

            {/* Summary Cards of Stock Alerts */}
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
                        <option value="PRODUCT">Produtos & Equipamentos</option>
                    </select>

                    {/* Settings Info Badge */}
                    <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-600">
                        <Sliders className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                            Critérios: Crítico ≤ <strong className="text-red-600">{stockAlertSettings.criticalStockThreshold} un.</strong> • Baixo ≤ <strong className="text-amber-600">{stockAlertSettings.lowStockThreshold} un.</strong>
                        </span>
                        <button
                            type="button"
                            onClick={onNavigateSettings}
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
                                                    onClick={() => onReplenishProduct(p)}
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
    )
}
export default DashboardStockAlertsTab
