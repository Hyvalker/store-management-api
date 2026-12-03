import {useState, useEffect} from 'react'
import {NavLink} from 'react-router-dom'
import {
    Store,
    Package,
    Users,
    ShoppingCart,
    BarChart3,
    Shield,
    Share2,
    Sliders,
    Lock,
    LogOut,
    MessageSquare,
    FileSpreadsheet,
    Truck,
    Building2,
    ClipboardList,
    X
} from 'lucide-react'
import {useAuth} from '../../contexts/AuthContext'
import {useToast} from '../../contexts/ToastContext'
import {getPendingNotesCount} from '../../services/systemNoteService'

interface SidebarProps {
    isOpen?: boolean
    onClose?: () => void
}

const storeMenuItems = [
    {label: 'Balcão / Início', path: '/', icon: Store},
    {label: 'Produtos & Estoque', path: '/products', icon: Package},
    {label: 'Vendas & Pedidos', path: '/orders', icon: ShoppingCart},
    {label: 'Clientes', path: '/customers', icon: Users},
    {label: 'Catálogo de Ofertas', path: '/catalog', icon: Share2},
    {label: 'Anotações & Sugestões', path: '/notes', icon: MessageSquare, hasBadge: true},
]

const devMenuItems = [
    {label: 'Anotações & Demandas', path: '/notes', icon: MessageSquare, hasBadge: true},
    {label: 'Produtos & Fotos', path: '/products', icon: Package},
    {label: 'Catálogo de Ofertas', path: '/catalog', icon: Share2},
]

function Sidebar({isOpen = false, onClose}: SidebarProps) {
    const {operator, isAdmin, isSuperAdmin, logout} = useAuth()
    const {toast} = useToast()
    const [pendingNotesCount, setPendingNotesCount] = useState(0)

    const activeMenuItems = isSuperAdmin ? devMenuItems : storeMenuItems

    useEffect(() => {
        if (!isSuperAdmin) {
            setPendingNotesCount(0)
            return
        }

        const fetchCount = () => {
            if (document.visibilityState === 'visible') {
                getPendingNotesCount().then(setPendingNotesCount).catch(() => {})
            }
        }

        fetchCount()
        const interval = setInterval(fetchCount, 20000)

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                fetchCount()
            }
        }
        document.addEventListener('visibilitychange', handleVisibilityChange)

        return () => {
            clearInterval(interval)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
    }, [isSuperAdmin])

    function handleLogout() {
        if (window.confirm('Deseja realmente encerrar a sessão?')) {
            logout()
            toast.info('Sessão encerrada com sucesso.', 'Até logo!')
        }
    }

    return (
        <>
            {/* Backdrop escuro para telas móveis */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden animate-in fade-in"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-col border-r border-slate-200 bg-white shadow-xl md:shadow-none transition-transform duration-200 ease-in-out md:static md:translate-x-0 md:h-screen md:sticky md:top-0 ${
                    isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
                }`}
            >
                {/* Brand Header */}
                <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 p-0.5 shadow-xs overflow-hidden border border-slate-800">
                            <img
                                src="/bamba-logo.png"
                                alt="Bamba Aqua"
                                className="h-full w-full object-contain rounded-full"
                            />
                        </div>
                        <div>
                            <h1 className="text-base font-bold tracking-tight text-slate-900 leading-tight">
                                Bamba Aqua
                            </h1>
                            <p className="text-xs text-sky-700 font-medium">Gestão & Balcão</p>
                        </div>
                    </div>

                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="md:hidden p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Fechar Menu"
                            aria-label="Fechar Menu"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    )}
                </div>

            {/* Main Navigation */}
            <div className="p-3">
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    {isSuperAdmin ? 'Painel Técnico / Dev' : 'Operação da Loja'}
                </p>
                <nav className="space-y-1">
                    {activeMenuItems.map((item) => {
                        const Icon = item.icon
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === '/'}
                                onClick={onClose}
                                className={({isActive}) =>
                                    `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                                        isActive
                                            ? 'bg-sky-50 text-sky-800 font-semibold shadow-xs'
                                            : 'text-slate-800 hover:bg-slate-50 hover:text-slate-900'
                                    }`
                                }
                            >
                                <div className="flex items-center gap-3">
                                    <Icon className="h-4 w-4" />
                                    <span>{item.label}</span>
                                </div>
                                {item.hasBadge && isSuperAdmin && pendingNotesCount > 0 && (
                                    <span
                                        className="rounded-full bg-rose-500 text-white px-2 py-0.5 text-[10px] font-bold shadow-xs"
                                        title={`${pendingNotesCount} foto(s) ou anotação(ões) pendente(s)`}
                                    >
                                        {pendingNotesCount}
                                    </span>
                                )}
                            </NavLink>
                        )
                    })}
                </nav>
            </div>

            {/* Separator / Management Area (Discrete - Apenas para Lojista e Operadores, oculta para Dev) */}
            {!isSuperAdmin && (
                <div className="mt-auto border-t border-slate-200 p-3 space-y-1">
                    <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600 flex items-center justify-between">
                        <span>Área Restrita</span>
                        <Shield className="h-3 w-3 text-slate-600" />
                    </p>

                    <NavLink
                        to="/dashboard"
                        onClick={onClose}
                        className={({isActive}) =>
                            `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                                isActive
                                    ? 'bg-slate-900 text-white font-semibold shadow-sm'
                                    : 'text-slate-800 hover:bg-slate-100'
                            }`
                        }
                    >
                        <div className="flex items-center gap-3">
                            <BarChart3 className="h-4 w-4" />
                            <span>Painel Gerencial</span>
                        </div>
                        {isAdmin ? (
                            <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                                Admin
                            </span>
                        ) : (
                            <Lock className="h-3 w-3 text-slate-400" />
                        )}
                    </NavLink>

                    <NavLink
                        to="/pre-orders"
                        onClick={onClose}
                        className={({isActive}) =>
                            `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                                isActive
                                    ? 'bg-sky-50 text-sky-800 font-semibold shadow-xs'
                                    : 'text-slate-800 hover:bg-slate-100'
                            }`
                        }
                    >
                        <div className="flex items-center gap-3">
                            <ClipboardList className="h-4 w-4" />
                            <span>Pedidos (Pré-Remessas)</span>
                        </div>
                        {!isAdmin && <Lock className="h-3 w-3 text-slate-400" />}
                    </NavLink>

                    <NavLink
                        to="/shipments"
                        onClick={onClose}
                        className={({isActive}) =>
                            `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                                isActive
                                    ? 'bg-sky-50 text-sky-800 font-semibold shadow-xs'
                                    : 'text-slate-800 hover:bg-slate-100'
                            }`
                        }
                    >
                        <div className="flex items-center gap-3">
                            <Truck className="h-4 w-4" />
                            <span>Remessas & Compras</span>
                        </div>
                        {!isAdmin && <Lock className="h-3 w-3 text-slate-400" />}
                    </NavLink>

                    <NavLink
                        to="/suppliers"
                        onClick={onClose}
                        className={({isActive}) =>
                            `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                                isActive
                                    ? 'bg-sky-50 text-sky-800 font-semibold shadow-xs'
                                    : 'text-slate-800 hover:bg-slate-100'
                            }`
                        }
                    >
                        <div className="flex items-center gap-3">
                            <Building2 className="h-4 w-4" />
                            <span>Fornecedores</span>
                        </div>
                        {!isAdmin && <Lock className="h-3 w-3 text-slate-400" />}
                    </NavLink>

                    <NavLink
                        to="/invoices"
                        onClick={onClose}
                        className={({isActive}) =>
                            `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                                isActive
                                    ? 'bg-sky-50 text-sky-800 font-semibold shadow-xs'
                                    : 'text-slate-800 hover:bg-slate-100'
                            }`
                        }
                    >
                        <div className="flex items-center gap-3">
                            <FileSpreadsheet className="h-4 w-4" />
                            <span>Notas de Entrada</span>
                        </div>
                        {!isAdmin && <Lock className="h-3 w-3 text-slate-400" />}
                    </NavLink>

                    <NavLink
                        to="/settings"
                        onClick={onClose}
                        className={({isActive}) =>
                            `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                                isActive
                                    ? 'bg-sky-50 text-sky-800 font-semibold shadow-xs'
                                    : 'text-slate-800 hover:bg-slate-100'
                            }`
                        }
                    >
                        <div className="flex items-center gap-3">
                            <Sliders className="h-4 w-4" />
                            <span>Configurações</span>
                        </div>
                        {!isAdmin && <Lock className="h-3 w-3 text-slate-400" />}
                    </NavLink>
                </div>
            )}

            {/* Operator Profile Footer */}
            {operator && (
                <div className={`p-3 border-t border-slate-200 ${isSuperAdmin ? 'mt-auto' : ''}`}>
                    <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-slate-50/80 border border-slate-100">
                        <div className="flex items-center gap-2 min-w-0">
                            <div className={`h-7 w-7 rounded-lg text-white flex items-center justify-center text-xs font-bold shrink-0 ${
                                isSuperAdmin ? 'bg-purple-600' : isAdmin ? 'bg-sky-600' : 'bg-emerald-600'
                            }`}>
                                {operator.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate leading-tight">
                                    {operator.name}
                                </p>
                                <p className="text-[10px] text-slate-600 truncate leading-none">
                                    {operator.role === 'SUPER_ADMIN' ? 'Dev / Suporte' : operator.role === 'ADMIN' ? 'Administrador' : 'Operador de Balcão'}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                            title="Sair"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>
            )}
        </aside>
        </>
    )
}

export default Sidebar