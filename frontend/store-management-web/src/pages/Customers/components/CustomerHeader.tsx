import {useState} from 'react'
import {
    ArrowLeft,
    Phone,
    Mail,
    MapPin,
    Fish,
    ShoppingBag,
    CheckCircle2,
    AlertCircle,
    Check,
    Smartphone
} from 'lucide-react'
import type {User} from '../../../types/user'
import {formatBrazilianPhone} from '../../../utils/phoneUtils'

interface CustomerHeaderProps {
    customer: User
    activeSection: 'aquariums' | 'orders'
    setActiveSection: (sec: 'aquariums' | 'orders') => void
    aquariumsCount: number
    ordersCount: number
    pendingOrdersCount: number
    feedbackMessage: string | null
    errorMessage: string | null
    onBack: () => void
}

export function CustomerHeader({
    customer,
    activeSection,
    setActiveSection,
    aquariumsCount,
    ordersCount,
    pendingOrdersCount,
    feedbackMessage,
    errorMessage,
    onBack,
}: CustomerHeaderProps) {
    const rawPhone = customer.phoneNumber ? customer.phoneNumber.replace(/\D/g, '') : null
    const whatsappPhone = rawPhone
        ? rawPhone.startsWith('55')
            ? rawPhone
            : `55${rawPhone}`
        : null

    const [copiedPortalLink, setCopiedPortalLink] = useState(false)

    const portalUrl = customer.portalToken
        ? `${window.location.origin}/meu-aquario?token=${customer.portalToken}`
        : `${window.location.origin}/meu-aquario`

    const whatsappPortalMessage = encodeURIComponent(
        `Olá ${customer.name}! 🐠 Aqui está seu link exclusivo para acompanhar seus testes de água, diagnósticos e a vitrine da Bamba Aqua no seu celular:\n\n${portalUrl}\n\n💡 Dica: No Safari (iPhone) ou Chrome (Android), toque em "Adicionar à Tela de Início" para salvar como um app sem precisar de senha!`
    )

    function handleCopyPortalLink() {
        navigator.clipboard.writeText(portalUrl)
        setCopiedPortalLink(true)
        setTimeout(() => setCopiedPortalLink(false), 3000)
    }

    return (
        <div className="space-y-4">
            {/* Navigation & Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onBack}
                        className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors shadow-xs cursor-pointer"
                        title="Voltar para Clientes"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                {customer.name}
                            </h1>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                                Cliente #{customer.id}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Caderno Técnico • Histórico de Aquários & Auditoria de Parâmetros
                        </p>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleCopyPortalLink}
                        className="flex items-center gap-1.5 px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer"
                        title="Copiar link exclusivo do cliente"
                    >
                        {copiedPortalLink ? (
                            <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="text-emerald-700 font-bold">Link Copiado!</span>
                            </>
                        ) : (
                            <>
                                <Smartphone className="h-3.5 w-3.5 text-sky-600" />
                                <span>Copiar Link do App</span>
                            </>
                        )}
                    </button>

                    {whatsappPhone && (
                        <a
                            href={`https://wa.me/${whatsappPhone}?text=${whatsappPortalMessage}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer"
                            title="Enviar link mágico do portal pelo WhatsApp"
                        >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Enviar Acesso ao App</span>
                        </a>
                    )}
                </div>
            </div>

            {/* Notifications */}
            {feedbackMessage && (
                <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-medium animate-in fade-in">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{feedbackMessage}</span>
                </div>
            )}

            {errorMessage && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs font-medium animate-in fade-in">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorMessage}</span>
                </div>
            )}

            {/* Customer Details Pill Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="flex items-center gap-2.5 text-slate-600 p-2 rounded-xl bg-slate-50">
                        <Mail className="h-4 w-4 text-sky-600 shrink-0" />
                        <span className="truncate">{customer.email || 'E-mail não informado'}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-slate-600 p-2 rounded-xl bg-slate-50">
                        <Phone className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="font-mono">{formatBrazilianPhone(customer.phoneNumber) || 'Telefone não informado'}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-slate-600 p-2 rounded-xl bg-slate-50">
                        <MapPin className="h-4 w-4 text-rose-600 shrink-0" />
                        <span className="truncate">{customer.address || 'Endereço não informado'}</span>
                    </div>
                </div>
            </div>

            {/* Main Section Navigation Switcher */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
                <button
                    type="button"
                    onClick={() => setActiveSection('aquariums')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeSection === 'aquariums'
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                    }`}
                >
                    <Fish className="h-4 w-4" />
                    <span>Aquários & Caderno Técnico</span>
                    <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                            activeSection === 'aquariums'
                                ? 'bg-sky-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                    >
                        {aquariumsCount}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveSection('orders')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeSection === 'orders'
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                    }`}
                >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Histórico de Compras & Pedidos</span>
                    <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                            activeSection === 'orders'
                                ? 'bg-sky-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                    >
                        {ordersCount}
                    </span>
                    {pendingOrdersCount > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500 text-white font-bold animate-pulse">
                            {pendingOrdersCount} pendente{pendingOrdersCount > 1 ? 's' : ''}
                        </span>
                    )}
                </button>
            </div>
        </div>
    )
}
export default CustomerHeader
