import {useEffect, useState} from 'react'
import type {FormEvent} from 'react'
import {Building2, X, AlertCircle, Save} from 'lucide-react'
import {createSupplier, updateSupplier} from '../../services/supplierService'
import type {Supplier} from '../../types/supplier'
import {useToast} from '../../contexts/ToastContext'
import {maskBrazilianPhone, handlePhoneKeyDown} from '../../utils/phoneUtils'
import {maskCpfCnpj} from '../../utils/documentUtils'

interface SupplierFormModalProps {
    isOpen: boolean
    supplier?: Supplier | null
    onClose: () => void
    onSaved: (supplier: Supplier) => void
}

export function SupplierFormModal({
    isOpen,
    supplier,
    onClose,
    onSaved
}: SupplierFormModalProps) {
    const {toast} = useToast()

    const [name, setName] = useState('')
    const [document, setDocument] = useState('')
    const [phone, setPhone] = useState('')
    const [email, setEmail] = useState('')
    const [notes, setNotes] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen) {
            setName(supplier?.name || '')
            setDocument(supplier?.document ? maskCpfCnpj(supplier.document) : '')
            setPhone(supplier?.phone ? maskBrazilianPhone(supplier.phone) : '')
            setEmail(supplier?.email || '')
            setNotes(supplier?.notes || '')
            setError(null)
        }
    }, [isOpen, supplier])

    if (!isOpen) return null

    async function handleSubmit(e: FormEvent) {
        e.preventDefault()
        if (!name.trim()) {
            setError('Informe o nome ou razão social do fornecedor.')
            return
        }

        setLoading(true)
        setError(null)

        try {
            const payload = {
                name: name.trim(),
                document: document.trim() || null,
                phone: phone.trim() || null,
                email: email.trim() || null,
                notes: notes.trim() || null
            }

            const saved = supplier
                ? await updateSupplier(supplier.id, payload)
                : await createSupplier(payload)

            toast.success(
                supplier
                    ? `Fornecedor "${saved.name}" atualizado com sucesso!`
                    : `Fornecedor "${saved.name}" cadastrado com sucesso!`,
                supplier ? 'Fornecedor Atualizado' : 'Novo Fornecedor'
            )
            onSaved(saved)
            onClose()
        } catch (err: unknown) {
            const data = (err as {response?: {data?: {message?: string; error?: string}}})?.response?.data
            const msg = data?.message || data?.error || 'Não foi possível salvar o fornecedor.'
            setError(msg)
            toast.error(msg, 'Erro ao Salvar')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                            <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                {supplier ? 'Editar Fornecedor' : 'Novo Fornecedor'}
                            </h3>
                            <p className="text-xs text-slate-500">
                                Cadastre distribuidores, importadores ou criadores parceiros.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="supplier-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nome / Razão Social <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="supplier-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex: AquaImports Distribuidora Ltda"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all font-medium"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="supplier-document" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                CNPJ / CPF
                            </label>
                            <input
                                id="supplier-document"
                                type="text"
                                value={document}
                                onChange={(e) => setDocument(maskCpfCnpj(e.target.value))}
                                placeholder="00.000.000/0000-00"
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all"
                            />
                        </div>

                        <div>
                            <label htmlFor="supplier-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Telefone / WhatsApp
                            </label>
                            <input
                                id="supplier-phone"
                                type="text"
                                value={phone}
                                onChange={(e) => setPhone(maskBrazilianPhone(e.target.value))}
                                onKeyDown={handlePhoneKeyDown}
                                placeholder="(11) 99999-9999"
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="supplier-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            E-mail Comercial
                        </label>
                        <input
                            id="supplier-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="pedidos@fornecedor.com.br"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all"
                        />
                    </div>

                    <div>
                        <label htmlFor="supplier-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Observações
                        </label>
                        <textarea
                            id="supplier-notes"
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Condições de frete aéreo, dias de envio, pedido mínimo, contato do vendedor..."
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all resize-none"
                        />
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center gap-2 px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                        >
                            <Save className="h-4 w-4" />
                            <span>{loading ? 'Salvando...' : supplier ? 'Salvar Alterações' : 'Cadastrar Fornecedor'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default SupplierFormModal
