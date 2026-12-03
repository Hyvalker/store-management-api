import React from 'react'
import { Droplets, Calendar, ShieldCheck, Sparkles } from 'lucide-react'
import type { BallingCalculationResult } from '../../services/ballingService'

interface BallingItemRow {
    element: string
    colorClass: string
    bgClass: string
    badgeClass: string
    dailyDoseMl: number
    daysRecommended: number
    totalDoseMl: number
    deltaText?: string
    instructions: string
}

interface BallingPrescriptionTableProps {
    calculation?: BallingCalculationResult | null
    customTitle?: string
    compact?: boolean
}

export const BallingPrescriptionTable: React.FC<BallingPrescriptionTableProps> = ({
    calculation,
    customTitle,
    compact = false,
}) => {
    if (!calculation) return null

    const rows: BallingItemRow[] = []

    if (calculation.monoPlan) {
        rows.push({
            element: calculation.monoPlan.componentName,
            colorClass: 'text-sky-950',
            bgClass: 'bg-sky-50/70 border-sky-200',
            badgeClass: 'bg-sky-100 text-sky-800',
            dailyDoseMl: calculation.monoPlan.dailyDoseMl,
            daysRecommended: calculation.monoPlan.daysRecommended,
            totalDoseMl: calculation.monoPlan.totalDoseMl,
            deltaText: calculation.monoPlan.deltaKh > 0
                ? `+${calculation.monoPlan.deltaKh} dKH`
                : `+${calculation.monoPlan.deltaCa} ppm Ca`,
            instructions: calculation.monoPlan.instructions,
        })
    }

    if (calculation.calciumPlan) {
        rows.push({
            element: `${calculation.calciumPlan.componentName} (Cálcio)`,
            colorClass: 'text-teal-950',
            bgClass: 'bg-teal-50/70 border-teal-200',
            badgeClass: 'bg-teal-100 text-teal-800',
            dailyDoseMl: calculation.calciumPlan.dailyDoseMl,
            daysRecommended: calculation.calciumPlan.daysRecommended,
            totalDoseMl: calculation.calciumPlan.totalDoseMl,
            deltaText: `+${calculation.calciumPlan.delta} ppm Ca`,
            instructions: calculation.calciumPlan.instructions,
        })
    }

    if (calculation.khPlan) {
        rows.push({
            element: `${calculation.khPlan.componentName} (Reserva/KH)`,
            colorClass: 'text-indigo-950',
            bgClass: 'bg-indigo-50/70 border-indigo-200',
            badgeClass: 'bg-indigo-100 text-indigo-800',
            dailyDoseMl: calculation.khPlan.dailyDoseMl,
            daysRecommended: calculation.khPlan.daysRecommended,
            totalDoseMl: calculation.khPlan.totalDoseMl,
            deltaText: `+${calculation.khPlan.delta} dKH`,
            instructions: calculation.khPlan.instructions,
        })
    }

    if (calculation.magnesiumPlan) {
        rows.push({
            element: `${calculation.magnesiumPlan.componentName} (Magnésio)`,
            colorClass: 'text-purple-950',
            bgClass: 'bg-purple-50/70 border-purple-200',
            badgeClass: 'bg-purple-100 text-purple-800',
            dailyDoseMl: calculation.magnesiumPlan.dailyDoseMl,
            daysRecommended: calculation.magnesiumPlan.daysRecommended,
            totalDoseMl: calculation.magnesiumPlan.totalDoseMl,
            deltaText: `+${calculation.magnesiumPlan.delta} ppm Mg`,
            instructions: calculation.magnesiumPlan.instructions,
        })
    }

    if (rows.length === 0) {
        return (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-emerald-800 font-bold text-xs">
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    <span>Parâmetros Balanceados!</span>
                </div>
                <p className="text-[11px] text-emerald-700">
                    Os níveis de KH, Cálcio e Magnésio estão estabilizados na faixa recomendada. Nenhuma dosagem corretiva emergencial é necessária.
                </p>
                <div className="pt-2 text-[11px] text-emerald-900 font-semibold">
                    Manutenção contínua sugerida: aprox. {calculation.maintenanceSuggestedDailyMl} mL/dia.
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {customTitle && (
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <Droplets className="h-3.5 w-3.5 text-sky-600" />
                        <span>{customTitle}</span>
                    </h5>
                    <span className="text-[10px] text-slate-400 font-medium">
                        Sistema: {calculation.brand.name}
                    </span>
                </div>
            )}

            {/* Clean Responsive Table */}
            <div className="overflow-hidden border border-slate-200 rounded-xl shadow-2xs bg-white">
                <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                        <tr>
                            <th className="py-2.5 px-3">Componente</th>
                            <th className="py-2.5 px-3 text-center">Dose Diária</th>
                            <th className="py-2.5 px-3 text-center">Duração</th>
                            <th className="py-2.5 px-3 text-right">Dose Total</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {rows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-3">
                                    <div className="flex flex-col">
                                        <span className="font-bold text-slate-900 leading-tight">
                                            {row.element}
                                        </span>
                                        {row.deltaText && (
                                            <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                                Ajuste: {row.deltaText}
                                            </span>
                                        )}
                                    </div>
                                </td>
                                <td className="py-3 px-3 text-center">
                                    <span className="inline-flex items-center px-2 py-1 rounded-lg font-mono font-black text-slate-900 bg-sky-50 border border-sky-100 text-xs">
                                        {row.dailyDoseMl} mL/dia
                                    </span>
                                </td>
                                <td className="py-3 px-3 text-center">
                                    <span className="inline-flex items-center gap-1 text-slate-600 font-medium text-[11px]">
                                        <Calendar className="h-3 w-3 text-slate-400" />
                                        <span>
                                            {row.daysRecommended} {row.daysRecommended === 1 ? 'dia' : 'dias'}
                                        </span>
                                    </span>
                                </td>
                                <td className="py-3 px-3 text-right">
                                    <span className="font-mono font-bold text-slate-900 text-xs">
                                        {row.totalDoseMl} mL
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Daily Maintenance Card */}
            {!compact && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700">
                        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>
                            <strong className="text-slate-900">Manutenção Diária Contínua Sugerida:</strong> Aprox.{' '}
                            <span className="font-mono font-bold text-sky-700">
                                {calculation.maintenanceSuggestedDailyMl} mL/dia
                            </span>{' '}
                            após a estabilização.
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

export default BallingPrescriptionTable
