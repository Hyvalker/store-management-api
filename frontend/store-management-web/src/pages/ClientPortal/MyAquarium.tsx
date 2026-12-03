import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
    Fish,
    Droplets,
    BookOpen,
    ShoppingBag,
    Phone,
    Calendar,
    Search,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    Download,
    LogOut,
    Stethoscope,
    X,
    Smartphone,
    Package,
    ClipboardList
} from 'lucide-react'
import {
    type ClientPortalUser,
    type ClientCatalogProduct,
    validateClientToken,
    loginClientByPhone,
    getClientAquariums,
    getClientWaterTests,
    getClientNotes,
    getClientCatalog,
    getClientPreOrders,
    getClientStoreSettings,
    getSavedPortalToken,
    savePortalToken,
    clearPortalToken,
} from '../../services/clientPortalService'
import type { Aquarium, WaterParameterTest, AquariumNote } from '../../types/aquarium'
import type { SubCategory } from '../../types/product'
import type { ClientPreOrderItem } from '../../types/preOrder'
import { ParameterBadge } from '../../components/aquarium/ParameterBadge'
import { ParameterTestSummaryAlert } from '../../components/aquarium/ParameterTestSummaryAlert'
import { getAnimalImage, getSubCategoryLabel } from '../../utils/animalImages'
import { applyPriceRounding, type PriceRoundingRule } from '../../services/settingsService'
import { maskBrazilianPhone, normalizePhone, handlePhoneKeyDown } from '../../utils/phoneUtils'

export const MyAquarium: React.FC = () => {
    // Auth & Identification States
    const [client, setClient] = useState<ClientPortalUser | null>(null)
    const [token, setToken] = useState<string | null>(null)
    const [loadingAuth, setLoadingAuth] = useState(true)
    const [authError, setAuthError] = useState<string | null>(null)

    // Manual Phone Login State
    const [phoneInput, setPhoneInput] = useState('')
    const [loggingIn, setLoggingIn] = useState(false)

    // Data States
    const [aquariums, setAquariums] = useState<Aquarium[]>([])
    const [selectedAquarium, setSelectedAquarium] = useState<Aquarium | null>(null)
    const [activeSection, setActiveSection] = useState<'aquariums' | 'catalog' | 'preorders'>('aquariums')
    const [aquariumTab, setAquariumTab] = useState<'latest' | 'history' | 'notes'>('latest')

    const [tests, setTests] = useState<WaterParameterTest[]>([])
    const [notes, setNotes] = useState<AquariumNote[]>([])
    const [loadingAquariumData, setLoadingAquariumData] = useState(false)

    // Catalog Showcase States
    const [catalogProducts, setCatalogProducts] = useState<ClientCatalogProduct[]>([])
    const [loadingCatalog, setLoadingCatalog] = useState(false)
    const [catalogCategory, setCatalogCategory] = useState<string>('ALL')
    const [catalogSearch, setCatalogSearch] = useState('')

    // Pre-Orders Showcase States
    const [preOrderItems, setPreOrderItems] = useState<ClientPreOrderItem[]>([])
    const [loadingPreOrders, setLoadingPreOrders] = useState(false)
    const [preOrderCategory, setPreOrderCategory] = useState<string>('ALL')
    const [preOrderSearch, setPreOrderSearch] = useState('')
    const [pixDiscountPercent, setPixDiscountPercent] = useState<number>(5)
    const [priceRounding, setPriceRounding] = useState<PriceRoundingRule>('none')
    const [storePhone, setStorePhone] = useState<string>('5521999999999')

    // PWA Install Guidance Modal
    const [showInstallGuide, setShowInstallGuide] = useState(false)

    // History expansion states
    const [expandedTestId, setExpandedTestId] = useState<number | null>(null)

    // 1. Initial Authentication Handler (URL Query ?token=... or localStorage)
    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search)
        const urlToken = searchParams.get('token')

        const effectiveToken = urlToken || getSavedPortalToken()

        if (effectiveToken) {
            setLoadingAuth(true)
            validateClientToken(effectiveToken)
                .then((userData) => {
                    setClient(userData)
                    setToken(userData.portalToken)
                    savePortalToken(userData.portalToken)
                    // Clean URL without refreshing
                    if (urlToken) {
                        window.history.replaceState({}, document.title, window.location.pathname)
                    }
                })
                .catch(() => {
                    clearPortalToken()
                    setAuthError('Link de acesso expirado ou inválido. Digite seu telefone abaixo para acessar.')
                })
                .finally(() => {
                    setLoadingAuth(false)
                })
        } else {
            setLoadingAuth(false)
        }
    }, [])

    // 2. Load Store Settings (Discounts & Parameter Thresholds)
    useEffect(() => {
        getClientStoreSettings()
            .then((settings) => {
                if (settings.STORE_INFO) {
                    try {
                        const parsed = JSON.parse(settings.STORE_INFO)
                        if (parsed.whatsapp) {
                            const digits = parsed.whatsapp.replace(/\D/g, '')
                            setStorePhone(digits.startsWith('55') ? digits : `55${digits}`)
                        }
                    } catch {
                        // ignore parse error
                    }
                }
                if (settings.PAYMENT_DISCOUNTS) {
                    try {
                        const parsed = JSON.parse(settings.PAYMENT_DISCOUNTS)
                        if (parsed.pix !== undefined) {
                            setPixDiscountPercent(Number(parsed.pix))
                        } else if (parsed.pixDiscountPercentage !== undefined) {
                            setPixDiscountPercent(Number(parsed.pixDiscountPercentage))
                        }
                        if (parsed.rounding) {
                            setPriceRounding(parsed.rounding as PriceRoundingRule)
                        }
                    } catch {
                        // ignore parse error
                    }
                }
                if (settings.WATER_PARAMETER_RULES) {
                    try {
                        localStorage.setItem('bamba_aqua_water_parameter_rules', settings.WATER_PARAMETER_RULES)
                    } catch {
                        // ignore storage error
                    }
                }
            })
            .catch(() => {})
    }, [])

    // 3. Load Aquariums when Client is Authenticated
    const loadAquariums = useCallback(async (clientToken: string) => {
        try {
            const list = await getClientAquariums(clientToken)
            setAquariums(list)
            if (list.length > 0) {
                setSelectedAquarium((prev) => prev || list[0])
            }
        } catch {
            // handle error
        }
    }, [])

    useEffect(() => {
        if (token) {
            loadAquariums(token)
        }
    }, [token, loadAquariums])

    // 4. Load Tests & Notes for Selected Aquarium
    const loadAquariumDetails = useCallback(async (clientToken: string, aquariumId: number) => {
        setLoadingAquariumData(true)
        try {
            const [testList, noteList] = await Promise.all([
                getClientWaterTests(clientToken, aquariumId),
                getClientNotes(clientToken, aquariumId),
            ])
            setTests(testList)
            setNotes(noteList)
        } catch {
            // handle error
        } finally {
            setLoadingAquariumData(false)
        }
    }, [])

    useEffect(() => {
        if (token && selectedAquarium) {
            loadAquariumDetails(token, selectedAquarium.id)
        }
    }, [token, selectedAquarium, loadAquariumDetails])

    // 5. Load Catalog Products
    const loadCatalog = useCallback(async () => {
        setLoadingCatalog(true)
        try {
            const items = await getClientCatalog()
            setCatalogProducts(items)
        } catch {
            // handle error
        } finally {
            setLoadingCatalog(false)
        }
    }, [])

    useEffect(() => {
        if (activeSection === 'catalog' && catalogProducts.length === 0) {
            loadCatalog()
        }
    }, [activeSection, catalogProducts.length, loadCatalog])

    // 6. Load Pre-Orders Catalog Showcase
    const loadPreOrders = useCallback(async () => {
        setLoadingPreOrders(true)
        try {
            const items = await getClientPreOrders()
            setPreOrderItems(items)
        } catch {
            // handle error
        } finally {
            setLoadingPreOrders(false)
        }
    }, [])

    useEffect(() => {
        if (client) {
            loadPreOrders()
        }
    }, [client, loadPreOrders])

    // Phone Login Submit Handler
    async function handlePhoneLogin(e: React.FormEvent) {
        e.preventDefault()
        const clean = normalizePhone(phoneInput)
        if (!clean) return

        if (clean.length < 10) {
            setAuthError('Número de telefone incompleto. Informe seu DDD e número completo cadastrado.')
            return
        }

        setLoggingIn(true)
        setAuthError(null)
        try {
            const userData = await loginClientByPhone(clean)
            setClient(userData)
            setToken(userData.portalToken)
            savePortalToken(userData.portalToken)
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
                || 'Não foi possível localizar o cliente. Verifique o número digitado ou fale com a loja.'
            setAuthError(msg)
        } finally {
            setLoggingIn(false)
        }
    }

    function handleLogout() {
        clearPortalToken()
        setClient(null)
        setToken(null)
        setAquariums([])
        setSelectedAquarium(null)
    }

    // Filtered Catalog
    const filteredCatalog = useMemo(() => {
        return catalogProducts.filter((p) => {
            // 1. Filtro por Categoria / Subcategoria
            let matchesCat = true

            if (catalogCategory !== 'ALL') {
                const sub = (p.subCategory || p.subcategory || '').toUpperCase()
                const cat = (p.category || p.type || '').toUpperCase()
                const name = (p.name || '').toLowerCase()

                switch (catalogCategory) {
                    case 'PEIXE':
                        matchesCat = sub === 'MARINE_FISH' || sub === 'FRESHWATER_FISH'
                        break
                    case 'CORAL':
                        matchesCat = sub === 'CORAL' || sub === 'OTHER_LIVING'
                        break
                    case 'INVERTEBRADO':
                        matchesCat = sub === 'MARINE_INVERTEBRATE' || sub === 'FRESHWATER_INVERTEBRATE'
                        break
                    case 'PLANTA':
                        matchesCat = sub === 'PLANT'
                        break
                    case 'EQUIPAMENTO':
                        matchesCat = sub === 'EQUIPMENT'
                        break
                    case 'RACAO':
                        matchesCat =
                            sub === 'SUPPLY' &&
                            (name.includes('raç') ||
                             name.includes('rac') ||
                             name.includes('flak') ||
                             name.includes('wafer') ||
                             name.includes('artemia') ||
                             name.includes('nori') ||
                             name.includes('alga') ||
                             name.includes('food'))
                        break
                    case 'SUPLEMENTO':
                        matchesCat =
                            sub === 'SUPPLY' &&
                            !(name.includes('raç') ||
                              name.includes('rac') ||
                              name.includes('flak') ||
                              name.includes('wafer') ||
                              name.includes('artemia') ||
                              name.includes('nori') ||
                              name.includes('alga') ||
                              name.includes('food'))
                        break
                    default:
                        matchesCat = sub === catalogCategory || cat === catalogCategory
                        break
                }
            }

            if (!matchesCat) return false

            // 2. Filtro por Busca Textual
            if (!catalogSearch.trim()) return true

            const term = catalogSearch.toLowerCase()
            const matchName = p.name.toLowerCase().includes(term)
            const matchSub = (p.subCategory || p.subcategory || '').toLowerCase().includes(term)
            return matchName || matchSub
        })
    }, [catalogProducts, catalogCategory, catalogSearch])

    // Filtered Pre-Orders Showcase
    const filteredPreOrders = useMemo(() => {
        return preOrderItems.filter((p) => {
            let matchesCat = true
            if (preOrderCategory !== 'ALL') {
                const sub = (p.subCategory || p.subcategory || '').toUpperCase()
                const cat = (p.category || p.type || '').toUpperCase()
                const name = (p.name || '').toLowerCase()

                switch (preOrderCategory) {
                    case 'PEIXE':
                        matchesCat = sub === 'MARINE_FISH' || sub === 'FRESHWATER_FISH'
                        break
                    case 'CORAL':
                        matchesCat = sub === 'CORAL' || sub === 'OTHER_LIVING'
                        break
                    case 'INVERTEBRADO':
                        matchesCat = sub === 'MARINE_INVERTEBRATE' || sub === 'FRESHWATER_INVERTEBRATE'
                        break
                    case 'PLANTA':
                        matchesCat = sub === 'PLANT'
                        break
                    case 'EQUIPAMENTO':
                        matchesCat = sub === 'EQUIPMENT'
                        break
                    case 'RACAO':
                        matchesCat =
                            sub === 'SUPPLY' &&
                            (name.includes('raç') ||
                             name.includes('rac') ||
                             name.includes('flak') ||
                             name.includes('wafer') ||
                             name.includes('artemia') ||
                             name.includes('nori') ||
                             name.includes('alga') ||
                             name.includes('food'))
                        break
                    case 'SUPLEMENTO':
                        matchesCat =
                            sub === 'SUPPLY' &&
                            !(name.includes('raç') ||
                              name.includes('rac') ||
                              name.includes('flak') ||
                              name.includes('wafer') ||
                              name.includes('artemia') ||
                              name.includes('nori') ||
                              name.includes('alga') ||
                              name.includes('food'))
                        break
                    default:
                        matchesCat = sub === preOrderCategory || cat === preOrderCategory
                        break
                }
            }
            if (!matchesCat) return false
            if (!preOrderSearch.trim()) return true
            const term = preOrderSearch.toLowerCase()
            return (
                p.name.toLowerCase().includes(term) ||
                (p.subCategory || p.subcategory || '').toLowerCase().includes(term) ||
                (p.preOrderTitle || '').toLowerCase().includes(term)
            )
        })
    }, [preOrderItems, preOrderCategory, preOrderSearch])

    // Format WhatsApp phone for store contact
    const storeWhatsApp = storePhone

    // Latest test
    const latestTest = tests.length > 0 ? tests[0] : null

    // Render loading splash screen
    if (loadingAuth) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white">
                <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-sky-600/20 border border-sky-500/30 flex items-center justify-center animate-pulse">
                        <Fish className="h-8 w-8 text-sky-400" />
                    </div>
                </div>
                <p className="text-sm font-semibold text-slate-300 mt-4 tracking-wide">
                    Carregando Meu Aquário...
                </p>
            </div>
        )
    }

    // Render Phone Login Card if not logged in
    if (!client || !token) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6">
                <div className="max-w-md w-full mx-auto my-auto py-8 space-y-6">
                    {/* Header Logo & Greeting */}
                    <div className="text-center space-y-3">
                        <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-950 p-1 border border-slate-800 shadow-xl overflow-hidden">
                            <img
                                src="/bamba-logo.png"
                                alt="Bamba Aqua"
                                className="h-full w-full object-contain rounded-full"
                            />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black tracking-tight text-white">
                                Bamba Aqua
                            </h1>
                            <p className="text-xs font-semibold text-sky-400 uppercase tracking-widest mt-0.5">
                                Portal do Cliente • Meu Aquário
                            </p>
                        </div>
                        <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                            Acompanhe os laudos técnicos de água do seu aquário, receituários de Balling e a vitrine da loja sem precisar de senha!
                        </p>
                    </div>

                    {/* Login Card */}
                    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md space-y-5">
                        {authError && (
                            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                                <span>{authError}</span>
                            </div>
                        )}

                        <form onSubmit={handlePhoneLogin} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                                    Número do WhatsApp Cadastrado na Loja
                                </label>
                                <div className="relative">
                                    <input
                                        type="tel"
                                        required
                                        value={phoneInput}
                                        onKeyDown={handlePhoneKeyDown}
                                        onChange={(e) => setPhoneInput(maskBrazilianPhone(e.target.value))}
                                        placeholder="(21) 99999-9999"
                                        maxLength={15}
                                        className="w-full px-4 py-3 bg-slate-950/80 border border-slate-700 rounded-xl text-sm font-semibold text-white placeholder-slate-500 focus:border-sky-500 focus:outline-hidden transition-colors"
                                    />
                                    <Phone className="h-4 w-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                                </div>
                                <span className="text-[11px] text-slate-500 block mt-1">
                                    Basta informar o mesmo número de contato do seu cadastro.
                                </span>
                            </div>

                            <button
                                type="submit"
                                disabled={loggingIn}
                                className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-black tracking-wide uppercase shadow-lg shadow-sky-600/30 transition-all disabled:opacity-50 cursor-pointer"
                            >
                                {loggingIn ? 'Identificando...' : 'Entrar no Meu Aquário'}
                            </button>
                        </form>

                        <div className="pt-3 border-t border-slate-800/80 text-center">
                            <p className="text-[11px] text-slate-400">
                                Dúvidas ou primeiro cadastro?{' '}
                                <a
                                    href={`https://wa.me/${storeWhatsApp}?text=${encodeURIComponent('Olá Marcelo, gostaria de acessar o Meu Aquário no sistema da Bamba Aqua!')}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sky-400 hover:underline font-bold"
                                >
                                    Fale com a Bamba Aqua
                                </a>
                            </p>
                        </div>
                    </div>
                </div>

                <footer className="text-center py-4 text-[11px] text-slate-500">
                    Bamba Aquários • Cuidando do seu pedaço de oceano 🐠
                </footer>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 sm:pb-16 antialiased selection:bg-sky-500 selection:text-white">
            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 shadow-md">
                <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-slate-950 p-0.5 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                            <img
                                src="/bamba-logo.png"
                                alt="Bamba Aqua"
                                className="h-full w-full object-contain rounded-full"
                            />
                        </div>
                        <div>
                            <div className="flex items-center gap-1.5">
                                <h1 className="text-sm font-black tracking-tight text-white">
                                    Bamba Aqua
                                </h1>
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                    APP
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-none">
                                Olá, <span className="text-sky-300 font-bold">{client.name.split(' ')[0]}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowInstallGuide(true)}
                            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            title="Salvar ícone no celular"
                        >
                            <Download className="h-3.5 w-3.5" />
                            <span>Instalar App</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                            title="Sair desta conta"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Main Section Navigation Switcher */}
                <div className="max-w-4xl mx-auto px-4 flex gap-1 border-t border-slate-800/80 pt-1">
                    <button
                        type="button"
                        onClick={() => setActiveSection('aquariums')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                            activeSection === 'aquariums'
                                ? 'border-sky-500 text-sky-400'
                                : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        <Fish className="h-4 w-4" />
                        <span>Meus Aquários & Testes</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300">
                            {aquariums.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveSection('catalog')}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                            activeSection === 'catalog'
                                ? 'border-sky-500 text-sky-400'
                                : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        <ShoppingBag className="h-4 w-4" />
                        <span>Vitrine</span>
                        <span className="hidden sm:inline text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Ao Vivo
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveSection('preorders')}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                            activeSection === 'preorders'
                                ? 'border-amber-400 text-amber-300'
                                : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        <ClipboardList className="h-4 w-4" />
                        <span>Pré-pedidos</span>
                        {preOrderItems.length > 0 && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                {preOrderItems.length}
                            </span>
                        )}
                    </button>
                </div>
            </header>

            {/* Mobile PWA Install Callout Banner */}
            <div className="bg-sky-900 text-white px-4 py-2 text-xs flex items-center justify-between sm:hidden shadow-xs">
                <div className="flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-sky-300 shrink-0" />
                    <span>Adicione à tela inicial para abrir como app!</span>
                </div>
                <button
                    type="button"
                    onClick={() => setShowInstallGuide(true)}
                    className="font-bold text-sky-200 underline cursor-pointer"
                >
                    Como fazer?
                </button>
            </div>

            {/* Main Content Area */}
            <main className="max-w-4xl mx-auto px-4 py-5 space-y-6">
                {/* SECTION 1: MEUS AQUÁRIOS & TESTES */}
                {activeSection === 'aquariums' && (
                    <div className="space-y-5 animate-in fade-in duration-150">
                        {/* Aquarium Selector (if more than 1) */}
                        {aquariums.length > 1 && (
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                                {aquariums.map((aq) => (
                                    <button
                                        key={aq.id}
                                        type="button"
                                        onClick={() => setSelectedAquarium(aq)}
                                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                                            selectedAquarium?.id === aq.id
                                                ? 'bg-slate-900 text-white shadow-xs'
                                                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                                        }`}
                                    >
                                        {aq.name} ({aq.volumeLiters || '?'}L)
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Selected Aquarium Card */}
                        {selectedAquarium ? (
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h2 className="text-lg font-bold text-slate-900">
                                                {selectedAquarium.name}
                                            </h2>
                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                                    selectedAquarium.type === 'MARINE'
                                                        ? 'bg-sky-100 text-sky-800'
                                                        : 'bg-emerald-100 text-emerald-800'
                                                }`}
                                            >
                                                {selectedAquarium.type === 'MARINE' ? 'Marinho Reef' : 'Água Doce'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {selectedAquarium.volumeLiters ? `${selectedAquarium.volumeLiters} Litros` : 'Volume não informado'}
                                            {selectedAquarium.description ? ` • ${selectedAquarium.description}` : ''}
                                        </p>
                                    </div>
                                    <div className="text-[11px] text-slate-500 font-semibold">
                                        {tests.length} análise{tests.length !== 1 ? 's' : ''} realizada{tests.length !== 1 ? 's' : ''}
                                    </div>
                                </div>

                                {/* Aquarium Sub-tabs */}
                                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                                    <button
                                        type="button"
                                        onClick={() => setAquariumTab('latest')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                            aquariumTab === 'latest'
                                                ? 'bg-sky-600 text-white shadow-2xs'
                                                : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        Última Medição
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAquariumTab('history')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                            aquariumTab === 'history'
                                                ? 'bg-sky-600 text-white shadow-2xs'
                                                : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        Histórico ({tests.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAquariumTab('notes')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                            aquariumTab === 'notes'
                                                ? 'bg-sky-600 text-white shadow-2xs'
                                                : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        Caderno de Bordo ({notes.length})
                                    </button>
                                </div>

                                {loadingAquariumData ? (
                                    <div className="py-12 text-center text-xs text-slate-400">
                                        Carregando dados do aquário...
                                    </div>
                                ) : (
                                    <>
                                        {/* TAB 1: ÚLTIMA MEDIÇÃO */}
                                        {aquariumTab === 'latest' && (
                                            <div className="space-y-4">
                                                {latestTest ? (
                                                    <div className="space-y-4">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                                                                <Calendar className="h-4 w-4 text-sky-600" />
                                                                <span>
                                                                    Coleta realizada em{' '}
                                                                    {new Date(latestTest.testDate).toLocaleDateString('pt-BR', {
                                                                        day: '2-digit',
                                                                        month: '2-digit',
                                                                        year: 'numeric',
                                                                        hour: '2-digit',
                                                                        minute: '2-digit',
                                                                    })}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Summary status alert */}
                                                        <ParameterTestSummaryAlert
                                                            test={latestTest}
                                                            aquariumType={selectedAquarium.type}
                                                        />

                                                        {/* Parameter Badges Grid */}
                                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                                                            {latestTest.ph !== undefined && latestTest.ph !== null && (
                                                                <ParameterBadge paramKey="ph" value={latestTest.ph} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.temperature !== undefined && latestTest.temperature !== null && (
                                                                <ParameterBadge paramKey="temperature" value={latestTest.temperature} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.salinity !== undefined && latestTest.salinity !== null && (
                                                                <ParameterBadge paramKey="salinity" value={latestTest.salinity} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.ammonia !== undefined && latestTest.ammonia !== null && (
                                                                <ParameterBadge paramKey="ammonia" value={latestTest.ammonia} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.nitrite !== undefined && latestTest.nitrite !== null && (
                                                                <ParameterBadge paramKey="nitrite" value={latestTest.nitrite} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.nitrate !== undefined && latestTest.nitrate !== null && (
                                                                <ParameterBadge paramKey="nitrate" value={latestTest.nitrate} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.phosphate !== undefined && latestTest.phosphate !== null && (
                                                                <ParameterBadge paramKey="phosphate" value={latestTest.phosphate} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.kh !== undefined && latestTest.kh !== null && (
                                                                <ParameterBadge paramKey="kh" value={latestTest.kh} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.gh !== undefined && latestTest.gh !== null && (
                                                                <ParameterBadge paramKey="gh" value={latestTest.gh} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.calcium !== undefined && latestTest.calcium !== null && (
                                                                <ParameterBadge paramKey="calcium" value={latestTest.calcium} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.magnesium !== undefined && latestTest.magnesium !== null && (
                                                                <ParameterBadge paramKey="magnesium" value={latestTest.magnesium} aquariumType={selectedAquarium.type} />
                                                            )}
                                                            {latestTest.silicate !== undefined && latestTest.silicate !== null && (
                                                                <ParameterBadge paramKey="silicate" value={latestTest.silicate} aquariumType={selectedAquarium.type} />
                                                            )}
                                                        </div>

                                                        {/* Diagnosis & Recommendations */}
                                                        {latestTest.diagnosisNotes && (
                                                            <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2">
                                                                <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs uppercase tracking-wider">
                                                                    <Stethoscope className="h-4 w-4 text-emerald-600" />
                                                                    <span>Diagnóstico & Dosagem Recomendada pela Equipe</span>
                                                                </div>
                                                                <p className="text-xs text-emerald-950 whitespace-pre-line font-medium leading-relaxed">
                                                                    {latestTest.diagnosisNotes}
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                                                        <Droplets className="h-8 w-8 text-slate-300 mx-auto" />
                                                        <p>Nenhuma análise de água cadastrada para este aquário ainda.</p>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* TAB 2: HISTÓRICO */}
                                        {aquariumTab === 'history' && (
                                            <div className="space-y-3">
                                                {tests.map((t) => {
                                                    const isExpanded = expandedTestId === t.id
                                                    return (
                                                        <div
                                                            key={t.id}
                                                            className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40"
                                                        >
                                                            <button
                                                                type="button"
                                                                onClick={() => setExpandedTestId(isExpanded ? null : t.id)}
                                                                className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
                                                            >
                                                                <div className="space-y-0.5">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-xs font-bold text-slate-900">
                                                                            {new Date(t.testDate).toLocaleDateString('pt-BR', {
                                                                                day: '2-digit',
                                                                                month: '2-digit',
                                                                                year: 'numeric',
                                                                            })}
                                                                        </span>
                                                                        {t.kh && (
                                                                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                                                                                KH: {t.kh}
                                                                            </span>
                                                                        )}
                                                                        {t.calcium && (
                                                                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-100 text-teal-800 font-bold">
                                                                                Ca: {t.calcium}
                                                                            </span>
                                                                        )}
                                                                        {t.magnesium && (
                                                                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">
                                                                                Mg: {t.magnesium}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-[11px] text-slate-500 line-clamp-1">
                                                                        {t.diagnosisNotes || 'Sem anotações adicionais'}
                                                                    </p>
                                                                </div>
                                                                {isExpanded ? (
                                                                    <ChevronUp className="h-4 w-4 text-slate-400" />
                                                                ) : (
                                                                    <ChevronDown className="h-4 w-4 text-slate-400" />
                                                                )}
                                                            </button>

                                                            {isExpanded && (
                                                                <div className="p-4 bg-white border-t border-slate-100 space-y-3">
                                                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                                                        {t.ph !== undefined && t.ph !== null && (
                                                                            <ParameterBadge paramKey="ph" value={t.ph} aquariumType={selectedAquarium.type} />
                                                                        )}
                                                                        {t.salinity !== undefined && t.salinity !== null && (
                                                                            <ParameterBadge paramKey="salinity" value={t.salinity} aquariumType={selectedAquarium.type} />
                                                                        )}
                                                                        {t.nitrate !== undefined && t.nitrate !== null && (
                                                                            <ParameterBadge paramKey="nitrate" value={t.nitrate} aquariumType={selectedAquarium.type} />
                                                                        )}
                                                                        {t.phosphate !== undefined && t.phosphate !== null && (
                                                                            <ParameterBadge paramKey="phosphate" value={t.phosphate} aquariumType={selectedAquarium.type} />
                                                                        )}
                                                                    </div>
                                                                    {t.diagnosisNotes && (
                                                                        <div className="p-3 bg-emerald-50 rounded-xl text-xs text-emerald-950 whitespace-pre-line font-medium">
                                                                            {t.diagnosisNotes}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        )}

                                        {/* TAB 3: CADERNO DE BORDO / ANOTAÇÕES */}
                                        {aquariumTab === 'notes' && (
                                            <div className="space-y-3">
                                                {notes.length === 0 ? (
                                                    <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                                                        <BookOpen className="h-8 w-8 text-slate-300 mx-auto" />
                                                        <p>Nenhuma anotação registrada pela equipe para este aquário.</p>
                                                    </div>
                                                ) : (
                                                    notes.map((n) => (
                                                        <div key={n.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 shadow-2xs">
                                                            <div className="flex items-center justify-between text-xs">
                                                                <span className="font-bold text-slate-900">
                                                                    {n.title || 'Observação Técnica'}
                                                                </span>
                                                                <span className="text-[11px] text-slate-400">
                                                                    {new Date(n.noteDate).toLocaleDateString('pt-BR', {
                                                                        day: '2-digit',
                                                                        month: '2-digit',
                                                                        year: 'numeric',
                                                                    })}
                                                                </span>
                                                            </div>
                                                            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                                                                {n.content}
                                                            </p>
                                                            {n.authorName && (
                                                                <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-100">
                                                                    Por: {n.authorName}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
                                <Fish className="h-10 w-10 text-slate-300 mx-auto" />
                                <h3 className="text-sm font-bold text-slate-800">
                                    Nenhum aquário cadastrado ainda
                                </h3>
                                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                    Peça à equipe da Bamba Aqua no balcão da loja para cadastrar seu aquário e fazer os primeiros testes de água gratuitos!
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* SECTION 2: VITRINE & CATÁLOGO AO VIVO */}
                {activeSection === 'catalog' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                        {/* Search & Category Filter Pills */}
                        <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                            <div className="relative">
                                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={catalogSearch}
                                    onChange={(e) => setCatalogSearch(e.target.value)}
                                    placeholder="Buscar peixe, coral, equipamento ou ração..."
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:border-sky-500 focus:outline-hidden"
                                />
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                                {[
                                    { id: 'ALL', label: 'Todos' },
                                    { id: 'PEIXE', label: '🐠 Peixes' },
                                    { id: 'CORAL', label: '🪸 Corais' },
                                    { id: 'INVERTEBRADO', label: '🦐 Invertebrados' },
                                    { id: 'PLANTA', label: '🌿 Plantas' },
                                    { id: 'EQUIPAMENTO', label: '⚙️ Equipamentos' },
                                    { id: 'RACAO', label: '🥣 Rações' },
                                    { id: 'SUPLEMENTO', label: '🧪 Suplementos' },
                                ].map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setCatalogCategory(cat.id)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                                            catalogCategory === cat.id
                                                ? 'bg-sky-600 text-white shadow-2xs'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Catalog Grid */}
                        {loadingCatalog ? (
                            <div className="py-16 text-center text-xs text-slate-400">
                                Carregando catálogo da loja...
                            </div>
                        ) : filteredCatalog.length === 0 ? (
                            <div className="py-16 text-center space-y-2 bg-white rounded-2xl border border-slate-200">
                                <ShoppingBag className="h-8 w-8 text-slate-300 mx-auto" />
                                <p className="text-xs font-semibold text-slate-600">
                                    Nenhum produto encontrado com os filtros atuais.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredCatalog.map((product) => {
                                    const rawPix = product.salePrice * (1 - pixDiscountPercent / 100)
                                    const pixPrice = applyPriceRounding(rawPix, priceRounding)
                                    const rawInstallment = product.salePrice / 3
                                    const installment3x = applyPriceRounding(rawInstallment, priceRounding)
                                    
                                    // Resolução inteligente da imagem: galeria local / slug de upload / fallback
                                    const resolvedImage = getAnimalImage({
                                        name: product.name,
                                        imageSlug: product.imageSlug,
                                        subCategory: (product.subCategory || product.subcategory) as SubCategory,
                                        type: product.type || product.category,
                                    })
                                    const imageUrl = resolvedImage || (product.hasImage ? `/api/products/${product.id}/image` : null)

                                    const whatsappProductMessage = encodeURIComponent(
                                        `Olá Bamba Aqua! Vi o item "${product.name}" na vitrine do Meu Aquário e tenho interesse em adquirir! Está disponível para entrega/retirada? 🐠`
                                    )

                                    return (
                                        <div
                                            key={product.id}
                                            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                                        >
                                            <div>
                                                {/* Product Image */}
                                                <div className="relative aspect-4/3 bg-slate-100 overflow-hidden flex items-center justify-center">
                                                    {imageUrl ? (
                                                        <>
                                                            <img
                                                                src={imageUrl}
                                                                alt={product.name}
                                                                className="w-full h-full object-cover"
                                                                loading="lazy"
                                                                onError={(e) => {
                                                                    const img = e.currentTarget as HTMLImageElement
                                                                    img.style.display = 'none'
                                                                    const fb = img.parentElement?.querySelector('.product-fallback-placeholder') as HTMLElement
                                                                    if (fb) fb.style.display = 'flex'
                                                                }}
                                                            />
                                                            <div className="product-fallback-placeholder w-full h-full hidden flex-col items-center justify-center p-4 text-center bg-slate-50">
                                                                {product.type === 'PRODUCT' ? (
                                                                    <Package className="h-10 w-10 text-slate-400 mb-1" />
                                                                ) : (
                                                                    <Fish className="h-10 w-10 text-sky-500 mb-1" />
                                                                )}
                                                                <span className="text-[10px] font-bold text-slate-500 line-clamp-2 px-2 uppercase tracking-wider">
                                                                    {product.name}
                                                                </span>
                                                                <span className="text-[9px] text-slate-400 font-medium mt-0.5">
                                                                    (Sem foto cadastrada)
                                                                </span>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-slate-50">
                                                            {product.type === 'PRODUCT' ? (
                                                                <Package className="h-10 w-10 text-slate-400 mb-1" />
                                                            ) : (
                                                                <Fish className="h-10 w-10 text-sky-500 mb-1" />
                                                            )}
                                                            <span className="text-[10px] font-bold text-slate-500 line-clamp-2 px-2 uppercase tracking-wider">
                                                                {product.name}
                                                            </span>
                                                            <span className="text-[9px] text-slate-400 font-medium mt-0.5">
                                                                (Sem foto cadastrada)
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div className="absolute top-2.5 right-2.5">
                                                        <span
                                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-xs ${
                                                                product.inStock
                                                                    ? 'bg-emerald-600/90 text-white'
                                                                    : 'bg-amber-600/90 text-white'
                                                            }`}
                                                        >
                                                            {product.inStock ? 'Disponível' : 'Consulte Loja'}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Content */}
                                                <div className="p-4 space-y-2">
                                                    <div>
                                                        <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                                                            {product.name}
                                                        </h4>
                                                        {product.subcategory && (
                                                            <p className="text-[11px] text-slate-500 font-medium">
                                                                {getSubCategoryLabel(product.subcategory as SubCategory)}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* Price Block */}
                                                    <div className="pt-2 border-t border-slate-100">
                                                        <div className="flex items-baseline gap-1.5">
                                                            <span className="text-lg font-black text-emerald-700">
                                                                R$ {pixPrice.toFixed(2).replace('.', ',')}
                                                            </span>
                                                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                                                no PIX (-{pixDiscountPercent}%)
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 font-medium">
                                                            ou R$ {Number(product.salePrice).toFixed(2).replace('.', ',')} em até 3x de R$ {installment3x.toFixed(2).replace('.', ',')}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* WhatsApp Reservation Button */}
                                            <div className="p-4 pt-0">
                                                <a
                                                    href={`https://wa.me/${storeWhatsApp}?text=${whatsappProductMessage}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                                                >
                                                    <Phone className="h-3.5 w-3.5" />
                                                    <span>Quero Este Item</span>
                                                </a>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* SECTION 3: CATÁLOGO DE PRÉ-PEDIDOS (CHEGANDO EM BREVE) */}
                {activeSection === 'preorders' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                        <div className="bg-gradient-to-r from-amber-50 to-sky-50 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3">
                            <div className="h-9 w-9 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
                                <ClipboardList className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Catálogo de Pré-pedidos (Próximas Chegadas)
                                </h3>
                                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                    Confira os animais e produtos previstos nos próximos pedidos da Bamba Aqua. Clique em <strong>Reservar no Pré-pedido</strong> para falar direto no WhatsApp e garantir o seu!
                                </p>
                            </div>
                        </div>

                        {/* Search & Category Filter Pills */}
                        <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                            <div className="relative">
                                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={preOrderSearch}
                                    onChange={(e) => setPreOrderSearch(e.target.value)}
                                    placeholder="Buscar peixe, coral ou produto em pré-pedido..."
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:border-amber-500 focus:outline-hidden"
                                />
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                                {[
                                    { id: 'ALL', label: 'Todos' },
                                    { id: 'PEIXE', label: '🐠 Peixes' },
                                    { id: 'CORAL', label: '🪸 Corais' },
                                    { id: 'INVERTEBRADO', label: '🦐 Invertebrados' },
                                    { id: 'PLANTA', label: '🌿 Plantas' },
                                    { id: 'EQUIPAMENTO', label: '⚙️ Equipamentos' },
                                    { id: 'RACAO', label: '🥣 Rações' },
                                    { id: 'SUPLEMENTO', label: '🧪 Suplementos' },
                                ].map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setPreOrderCategory(cat.id)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                                            preOrderCategory === cat.id
                                                ? 'bg-amber-500 text-white shadow-2xs'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {loadingPreOrders ? (
                            <div className="py-16 text-center text-xs text-slate-400">
                                Carregando catálogo de pré-pedidos...
                            </div>
                        ) : filteredPreOrders.length === 0 ? (
                            <div className="py-16 text-center space-y-2 bg-white rounded-2xl border border-slate-200">
                                <ClipboardList className="h-8 w-8 text-slate-300 mx-auto" />
                                <p className="text-xs font-semibold text-slate-600">
                                    Nenhum item em pré-pedido disponível com os filtros atuais.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredPreOrders.map((item) => {
                                    const rawPix = item.salePrice * (1 - pixDiscountPercent / 100)
                                    const pixPrice = applyPriceRounding(rawPix, priceRounding)
                                    const rawInstallment = item.salePrice / 3
                                    const installment3x = applyPriceRounding(rawInstallment, priceRounding)

                                    const resolvedImage = getAnimalImage({
                                        name: item.name,
                                        imageSlug: item.imageSlug,
                                        subCategory: (item.subCategory || item.subcategory) as SubCategory,
                                        type: item.type || item.category,
                                    })
                                    const imageUrl = resolvedImage || (item.hasImage ? `/api/pre-orders/items/${item.id}/image` : null)

                                    const arrivalLabel = item.expectedArrivalDate
                                        ? (() => {
                                              const [y, m, d] = item.expectedArrivalDate.split('T')[0].split('-')
                                              return y && m && d ? `${d}/${m}/${y}` : item.expectedArrivalDate
                                          })()
                                        : null

                                    const whatsappPreOrderMessage = encodeURIComponent(
                                        `Olá Bamba Aqua! Vi o item "${item.name}" no catálogo de Pré-pedidos do Meu Aquário${arrivalLabel ? ` (previsão ${arrivalLabel})` : ''} e gostaria de reservar! 🐠`
                                    )

                                    return (
                                        <div
                                            key={item.id}
                                            className="bg-white rounded-2xl border border-amber-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                                        >
                                            <div>
                                                {/* Image */}
                                                <div className="relative aspect-4/3 bg-slate-100 overflow-hidden flex items-center justify-center">
                                                    {imageUrl ? (
                                                        <>
                                                            <img
                                                                src={imageUrl}
                                                                alt={item.name}
                                                                className="w-full h-full object-cover"
                                                                loading="lazy"
                                                                onError={(e) => {
                                                                    const img = e.currentTarget as HTMLImageElement
                                                                    img.style.display = 'none'
                                                                    const fb = img.parentElement?.querySelector('.product-fallback-placeholder') as HTMLElement
                                                                    if (fb) fb.style.display = 'flex'
                                                                }}
                                                            />
                                                            <div className="product-fallback-placeholder w-full h-full hidden flex-col items-center justify-center p-4 text-center bg-slate-50">
                                                                {item.type === 'PRODUCT' ? (
                                                                    <Package className="h-10 w-10 text-slate-400 mb-1" />
                                                                ) : (
                                                                    <Fish className="h-10 w-10 text-amber-500 mb-1" />
                                                                )}
                                                                <span className="text-[10px] font-bold text-slate-500 line-clamp-2 px-2 uppercase tracking-wider">
                                                                    {item.name}
                                                                </span>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-slate-50">
                                                            {item.type === 'PRODUCT' ? (
                                                                <Package className="h-10 w-10 text-slate-400 mb-1" />
                                                            ) : (
                                                                <Fish className="h-10 w-10 text-amber-500 mb-1" />
                                                            )}
                                                            <span className="text-[10px] font-bold text-slate-500 line-clamp-2 px-2 uppercase tracking-wider">
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div className="absolute top-2.5 right-2.5">
                                                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full backdrop-blur-xs bg-amber-500/95 text-slate-950 shadow-xs">
                                                            Pré-pedido
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Content */}
                                                <div className="p-4 space-y-2">
                                                    <div>
                                                        <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                                                            {item.name}
                                                        </h4>
                                                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                                            {(item.subCategory || item.subcategory) && (
                                                                <span className="text-[11px] text-slate-500 font-medium">
                                                                    {getSubCategoryLabel((item.subCategory || item.subcategory) as SubCategory)}
                                                                </span>
                                                            )}
                                                            {arrivalLabel && (
                                                                <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                                                    Prev. {arrivalLabel}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {item.notes && (
                                                            <p className="text-[11px] text-slate-500 italic mt-1">
                                                                {item.notes}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* Price Block */}
                                                    <div className="pt-2 border-t border-slate-100">
                                                        <div className="flex items-baseline gap-1.5">
                                                            <span className="text-lg font-black text-emerald-700">
                                                                R$ {pixPrice.toFixed(2).replace('.', ',')}
                                                            </span>
                                                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                                                no PIX (-{pixDiscountPercent}%)
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 font-medium">
                                                            ou R$ {Number(item.salePrice).toFixed(2).replace('.', ',')} em até 3x de R$ {installment3x.toFixed(2).replace('.', ',')}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* WhatsApp Reservation Button */}
                                            <div className="p-4 pt-0">
                                                <a
                                                    href={`https://wa.me/${storeWhatsApp}?text=${whatsappPreOrderMessage}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-extrabold transition-colors shadow-2xs cursor-pointer"
                                                >
                                                    <Phone className="h-3.5 w-3.5" />
                                                    <span>Reservar no Pré-pedido</span>
                                                </a>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Floating WhatsApp Quick Action Button */}
            <div className="fixed bottom-4 right-4 z-40">
                <a
                    href={`https://wa.me/${storeWhatsApp}?text=${encodeURIComponent(`Olá Bamba Aqua, sou ${client.name} e estou acompanhando meus testes de água no Meu Aquário!`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full font-bold text-xs shadow-2xl shadow-emerald-900/50 transition-all hover:scale-105 cursor-pointer"
                >
                    <Phone className="h-4 w-4" />
                    <span>Falar com BambaAqua</span>
                </a>
            </div>

            {/* PWA Install Guide Modal */}
            {showInstallGuide && (
                <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-slate-900">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
                                    <Smartphone className="h-5 w-5" />
                                </div>
                                <h3 className="font-bold text-sm text-slate-900">
                                    Como Salvar no Celular
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowInstallGuide(false)}
                                className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-4 text-xs">
                            <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-100">
                                <h4 className="font-bold text-slate-900 flex items-center gap-1">
                                    <span>🍏 Se você usa iPhone (Safari):</span>
                                </h4>
                                <ol className="list-decimal list-inside space-y-1 text-slate-600 leading-relaxed">
                                    <li>Abra esta página no Safari.</li>
                                    <li>Toque no botão <strong>Compartilhar</strong> (ícone de quadrado com seta para cima).</li>
                                    <li>Role para baixo e selecione <strong>&quot;Adicionar à Tela de Início&quot;</strong>.</li>
                                </ol>
                            </div>

                            <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-100">
                                <h4 className="font-bold text-slate-900 flex items-center gap-1">
                                    <span>🤖 Se você usa Android (Chrome):</span>
                                </h4>
                                <ol className="list-decimal list-inside space-y-1 text-slate-600 leading-relaxed">
                                    <li>Abra esta página no Chrome.</li>
                                    <li>Toque no menu de <strong>3 pontinhos</strong> (canto superior direito).</li>
                                    <li>Selecione <strong>&quot;Instalar aplicativo&quot;</strong> ou <strong>&quot;Adicionar à tela inicial&quot;</strong>.</li>
                                </ol>
                            </div>

                            <p className="text-[11px] text-slate-500 text-center">
                                Pronto! O ícone da Bamba Aqua ficará salvo na tela do seu celular e abrirá direto no seu aquário.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowInstallGuide(false)}
                            className="w-full py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            Entendi!
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default MyAquarium
