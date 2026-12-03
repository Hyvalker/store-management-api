import {
    Calendar,
    FlaskConical,
    Check,
    Copy,
    Edit3,
    Trash2,
    MessageSquare,
    Droplets,
    Stethoscope
} from 'lucide-react'
import type {Aquarium, WaterParameterTest} from '../../../types/aquarium'
import {ParameterBadge} from '../../../components/aquarium/ParameterBadge'
import {ParameterTestSummaryAlert} from '../../../components/aquarium/ParameterTestSummaryAlert'

interface CustomerWaterTestsTabProps {
    tests: WaterParameterTest[]
    loadingTests: boolean
    selectedAquarium: Aquarium
    copiedTestId: number | null
    onCopyReport: (test: WaterParameterTest) => void
    onOpenBallingModal: (test: WaterParameterTest) => void
    onEditTest: (test: WaterParameterTest) => void
    onDeleteTest: (testId: number) => void
}

export function CustomerWaterTestsTab({
    tests,
    loadingTests,
    selectedAquarium,
    copiedTestId,
    onCopyReport,
    onOpenBallingModal,
    onEditTest,
    onDeleteTest,
}: CustomerWaterTestsTabProps) {
    if (loadingTests) {
        return (
            <div className="py-12 text-center text-xs text-slate-400">
                Carregando medições...
            </div>
        )
    }

    if (tests.length === 0) {
        return (
            <div className="py-12 text-center space-y-2">
                <Droplets className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                    Nenhuma medição registrada para este aquário ainda.
                </p>
                <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                    Clique em &quot;Registrar Nova Medição&quot; para anotar os níveis de pH, Nitrato, Fosfato, KH, Salinidade e o diagnóstico do operador.
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {tests.map((t) => {
                const formattedDate = new Date(t.testDate).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })

                return (
                    <div
                        key={t.id}
                        className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white transition-all space-y-4 shadow-xs"
                    >
                        {/* Test Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-sky-600" />
                                <span className="text-xs font-bold text-slate-900 font-mono">
                                    {formattedDate}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                {(selectedAquarium.type === 'MARINE' || t.kh !== undefined || t.calcium !== undefined || t.magnesium !== undefined) && (
                                    <button
                                        type="button"
                                        onClick={() => onOpenBallingModal(t)}
                                        className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer"
                                        title="Calcular dosagem do Método Balling para este teste"
                                    >
                                        <FlaskConical className="h-3.5 w-3.5 text-sky-600" />
                                        <span>Calculadora Balling</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => onCopyReport(t)}
                                    className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                                    title="Copiar laudo formatado para enviar no WhatsApp"
                                >
                                    {copiedTestId === t.id ? (
                                        <>
                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            <span>Copiado!</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5" />
                                            <span>Copiar p/ WhatsApp</span>
                                        </>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onEditTest(t)}
                                    className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Editar medição"
                                >
                                    <Edit3 className="h-3.5 w-3.5" />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDeleteTest(t.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Excluir medição"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>

                        {/* Client Report (Relato do cliente) if filled */}
                        {t.clientReport && (
                            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-amber-900 text-[11px] uppercase tracking-wider">
                                    <MessageSquare className="h-3.5 w-3.5 text-amber-600" />
                                    <span>Relato do Cliente</span>
                                </div>
                                <p className="text-amber-950 font-medium">
                                    &quot;{t.clientReport}&quot;
                                </p>
                            </div>
                        )}

                        {/* Parameter Test Summary Alert */}
                        <ParameterTestSummaryAlert
                            test={t}
                            aquariumType={selectedAquarium.type}
                        />

                        {/* Parameters Grid: Intelligent Badges */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                            {t.ph !== undefined && t.ph !== null && (
                                <ParameterBadge
                                    paramKey="ph"
                                    value={t.ph}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.temperature !== undefined && t.temperature !== null && (
                                <ParameterBadge
                                    paramKey="temperature"
                                    value={t.temperature}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.salinity !== undefined && t.salinity !== null && (
                                <ParameterBadge
                                    paramKey="salinity"
                                    value={t.salinity}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.ammonia !== undefined && t.ammonia !== null && (
                                <ParameterBadge
                                    paramKey="ammonia"
                                    value={t.ammonia}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.nitrite !== undefined && t.nitrite !== null && (
                                <ParameterBadge
                                    paramKey="nitrite"
                                    value={t.nitrite}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.nitrate !== undefined && t.nitrate !== null && (
                                <ParameterBadge
                                    paramKey="nitrate"
                                    value={t.nitrate}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.phosphate !== undefined && t.phosphate !== null && (
                                <ParameterBadge
                                    paramKey="phosphate"
                                    value={t.phosphate}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.kh !== undefined && t.kh !== null && (
                                <ParameterBadge
                                    paramKey="kh"
                                    value={t.kh}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.gh !== undefined && t.gh !== null && (
                                <ParameterBadge
                                    paramKey="gh"
                                    value={t.gh}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.calcium !== undefined && t.calcium !== null && (
                                <ParameterBadge
                                    paramKey="calcium"
                                    value={t.calcium}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.magnesium !== undefined && t.magnesium !== null && (
                                <ParameterBadge
                                    paramKey="magnesium"
                                    value={t.magnesium}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                            {t.silicate !== undefined && t.silicate !== null && (
                                <ParameterBadge
                                    paramKey="silicate"
                                    value={t.silicate}
                                    aquariumType={selectedAquarium.type}
                                />
                            )}
                        </div>

                        {/* Diagnosis & Recommendations Notes if filled */}
                        {t.diagnosisNotes && (
                            <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-emerald-900 text-[11px] uppercase tracking-wider">
                                    <Stethoscope className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>Diagnóstico & Recomendações (Equipe Bamba Aqua)</span>
                                </div>
                                <p className="text-emerald-950 whitespace-pre-line font-medium">
                                    {t.diagnosisNotes}
                                </p>
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
export default CustomerWaterTestsTab
