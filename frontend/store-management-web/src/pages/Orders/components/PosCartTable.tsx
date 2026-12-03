import {ShoppingCart, Minus, Plus, Trash2, AlertCircle, CheckCircle2} from 'lucide-react'
import type {Product} from '../../../types/product'

export interface CartItem {
    product: Product
    quantity: number
}

interface PosCartTableProps {
    cart: CartItem[]
    updateQuantity: (productId: number, newQty: number) => void
    removeFromCart: (productId: number) => void
    clearCart: () => void
    orderError: string | null
    orderSuccess: string | null
}

export function PosCartTable({
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    orderError,
    orderSuccess,
}: PosCartTableProps) {
    const totalItems = cart.reduce((a, b) => a + b.quantity, 0)

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4 text-sky-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                        Itens no Carrinho ({totalItems} itens)
                    </h3>
                </div>

                {cart.length > 0 && (
                    <button
                        type="button"
                        onClick={clearCart}
                        className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                    >
                        Esvaziar Carrinho
                    </button>
                )}
            </div>

            {cart.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                    Nenhum produto no carrinho. Busque acima ou bipe o código de barras para começar a venda.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-600">
                        <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="py-2.5 px-3">Produto</th>
                                <th className="py-2.5 px-3 text-right">Unitário</th>
                                <th className="py-2.5 px-3 text-center">Quantidade</th>
                                <th className="py-2.5 px-3 text-right">Subtotal</th>
                                <th className="py-2.5 px-2 text-center w-8"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {cart.map((item) => {
                                const subtotal = Number(item.product.salePrice || 0) * item.quantity
                                const isLowStock = item.quantity > item.product.quantity
                                return (
                                    <tr key={item.product.id} className="hover:bg-slate-50/50">
                                        <td className="py-3 px-3">
                                            <p className="font-semibold text-slate-900">
                                                {item.product.name}
                                            </p>
                                            <span className="text-[10px] text-slate-400">
                                                Estoque: {item.product.quantity} un.
                                            </span>
                                            {isLowStock && (
                                                <p className="text-[10px] font-bold text-rose-600">
                                                    Atenção: Qtd maior que o estoque atual!
                                                </p>
                                            )}
                                        </td>
                                        <td className="py-3 px-3 text-right font-mono text-slate-600">
                                            R$ {Number(item.product.salePrice || 0).toFixed(2)}
                                        </td>
                                        <td className="py-3 px-3">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item.product.id,
                                                            item.quantity - 1
                                                        )
                                                    }
                                                    className="h-6 w-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold cursor-pointer"
                                                >
                                                    <Minus className="h-3 w-3" />
                                                </button>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={item.quantity}
                                                    onChange={(e) =>
                                                        updateQuantity(
                                                            item.product.id,
                                                            Number(e.target.value)
                                                        )
                                                    }
                                                    className="w-12 text-center py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-bold"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item.product.id,
                                                            item.quantity + 1
                                                        )
                                                    }
                                                    className="h-6 w-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold cursor-pointer"
                                                >
                                                    <Plus className="h-3 w-3" />
                                                </button>
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                                            R$ {subtotal.toFixed(2)}
                                        </td>
                                        <td className="py-3 px-2 text-center">
                                            <button
                                                type="button"
                                                onClick={() => removeFromCart(item.product.id)}
                                                className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                                title="Remover item"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {orderError && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{orderError}</span>
                </div>
            )}

            {orderSuccess && (
                <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{orderSuccess}</span>
                </div>
            )}
        </div>
    )
}
export default PosCartTable
