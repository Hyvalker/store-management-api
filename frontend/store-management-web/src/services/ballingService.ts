import {api} from './api'

export interface BallingBrand {
    id: string
    name: string
    description: string
    isMonocomponent?: boolean
    components: {
        kh?: {
            name: string
            formulaFactor: number // dose (mL) = (deltaKH * volumeL) / formulaFactor
            instructions: string
        }
        calcium?: {
            name: string
            formulaFactor: number // dose (mL) = (deltaCa * volumeL) / formulaFactor
            instructions: string
        }
        magnesium?: {
            name: string
            formulaFactor: number // dose (mL) = (deltaMg * volumeL) / formulaFactor
            instructions: string
        }
        mono?: {
            name: string
            formulaFactorKh: number
            formulaFactorCa: number
            instructions: string
        }
    }
    maintenanceSuggestedMlPer100L: number // dose diária média de manutenção
}

export const DEFAULT_BALLING_BRANDS: BallingBrand[] = [
    {
        id: 'oceantech_ionic',
        name: 'OceanTech Ionic (Ionic Ca, Ionic KH, Ionic Mg)',
        description: 'Kit líquido nacional de altíssima pureza com balanceamento iônico.',
        components: {
            kh: {
                name: 'OceanTech Ionic KH',
                formulaFactor: 12.5, // 2 mL / 50L = +0.5 dKH
                instructions: 'Dosar preferencialmente pela manhã em local de alto fluxo (sump ou próximo a bombas de circulação).'
            },
            calcium: {
                name: 'OceanTech Ionic Ca',
                formulaFactor: 95.0, // 2 mL / 50L = +3.8 ppm Ca
                instructions: 'Dosar com intervalo de pelo menos 30 a 60 minutos do componente KH para evitar precipitação.'
            },
            magnesium: {
                name: 'OceanTech Ionic Mg',
                formulaFactor: 12.0, // 2 mL / 50L = +0.48 ppm Mg
                instructions: 'Corrija o magnésio preferencialmente antes ou junto com o cálcio para estabilizar a biodisponibilidade.'
            }
        },
        maintenanceSuggestedMlPer100L: 3
    },
    {
        id: 'aquaforest_component',
        name: 'Aquaforest Component 1+ 2+ 3+',
        description: 'Método Balling balanceado 1:1:1 com elementos traço integrados.',
        components: {
            kh: {
                name: 'Aquaforest Component 2+ (KH/Buffer)',
                formulaFactor: 5.0, // 10 mL / 100L = +0.5 dKH
                instructions: 'Dosar no sump com boa circulação. Manter dosagem equilibrada com os componentes 1+ e 3+.'
            },
            calcium: {
                name: 'Aquaforest Component 1+ (Ca & Sr)',
                formulaFactor: 70.0, // 10 mL / 100L = +7 ppm Ca
                instructions: 'Contém Cálcio, Estrôncio e Bário. Dosar com separação de tempo do Componente 2+.'
            },
            magnesium: {
                name: 'Aquaforest Component 3+ (Mg & K)',
                formulaFactor: 12.0, // 10 mL / 100L = +1.2 ppm Mg
                instructions: 'Contém Magnésio, Potássio e Iodo. Auxilia na coloração e imunidade dos corais.'
            }
        },
        maintenanceSuggestedMlPer100L: 10
    },
    {
        id: 'tropic_marin_afr',
        name: 'Tropic Marin All-For-Reef (Monocomponente)',
        description: 'Solução completa monocomponente orgânica que libera Ca, KH e minerais sem alterar a salinidade.',
        isMonocomponent: true,
        components: {
            mono: {
                name: 'Tropic Marin All-For-Reef',
                formulaFactorKh: 8.0, // 5 mL / 100L = +0.4 dKH (também fornece +2.8 ppm Ca)
                formulaFactorCa: 56.0,
                instructions: 'Dose gradualmente. A biotransformação pelas bactérias leva de 12 a 24h para elevar o KH aferível no teste.'
            }
        },
        maintenanceSuggestedMlPer100L: 5
    },
    {
        id: 'tropic_marin_balling',
        name: 'Tropic Marin Original Balling (Part A, B, C)',
        description: 'O clássico sistema Balling triplo com sal marinho livre de NaCl (Part C).',
        components: {
            kh: {
                name: 'Tropic Marin Part B (Alkalinity / KH)',
                formulaFactor: 10.0, // 25 mL / 100L = +2.5 dKH
                instructions: 'Misturar suavemente na queda de água do sump.'
            },
            calcium: {
                name: 'Tropic Marin Part A (Calcium Chloride)',
                formulaFactor: 60.0, // 25 mL / 100L = +15 ppm Ca
                instructions: 'Dosar em horários alternados da Parte B.'
            },
            magnesium: {
                name: 'Tropic Marin Part C (Sal Mineral sem NaCl / Mg)',
                formulaFactor: 20.0,
                instructions: 'Mantenha a proporção de partes iguais para conservar o equilíbrio iônico da água salgada.'
            }
        },
        maintenanceSuggestedMlPer100L: 15
    },
    {
        id: 'red_sea_foundation',
        name: 'Red Sea Reef Foundation (A, B, C)',
        description: 'Sistema Foundation de alta concentração formulado para crescimento e coloração rápida de corais.',
        components: {
            kh: {
                name: 'Red Sea Foundation B (Buffer / KH)',
                formulaFactor: 10.0, // 1 mL / 100L = +0.1 dKH
                instructions: 'Dosar lentamente em local de fluxo rápido. 1 mL em 100L eleva 0.1 dKH.'
            },
            calcium: {
                name: 'Red Sea Foundation A (Calcium + Sr & Ba)',
                formulaFactor: 200.0, // 1 mL / 100L = +2 ppm Ca
                instructions: '1 mL em 100L eleva 2.0 ppm de Cálcio.'
            },
            magnesium: {
                name: 'Red Sea Foundation C (Magnesium)',
                formulaFactor: 100.0, // 1 mL / 100L = +1 ppm Mg
                instructions: '1 mL em 100L eleva 1.0 ppm de Magnésio.'
            }
        },
        maintenanceSuggestedMlPer100L: 5
    },
    {
        id: 'fauna_marin_balling_light',
        name: 'Fauna Marin Balling Light System',
        description: 'Sistema consagrado internacionalmente com microelementos Trace 1, 2 e 3.',
        components: {
            kh: {
                name: 'Fauna Marin KH/Alkalinity Power',
                formulaFactor: 10.0, // 10 mL / 100L = +1.0 dKH
                instructions: 'Adicionar perto da bomba de retorno com vazão rápida.'
            },
            calcium: {
                name: 'Fauna Marin Calcium Power',
                formulaFactor: 110.0, // 10 mL / 100L = +11 ppm Ca
                instructions: 'Não misturar concentrado com o componente KH.'
            },
            magnesium: {
                name: 'Fauna Marin Magnesium Power',
                formulaFactor: 100.0, // 10 mL / 100L = +10 ppm Mg
                instructions: 'Estabilize o magnésio para evitar quedas repentinas de reserva alcalina.'
            }
        },
        maintenanceSuggestedMlPer100L: 10
    },
    {
        id: 'custom_balling_manual',
        name: 'Personalizado / Sais P.A. (Fórmula Manual)',
        description: 'Fórmula personalizada configurada manualmente pelo aquarista ou com sais P.A. de alta pureza.',
        components: {
            kh: {
                name: 'Solução KH Personalizada (Bicarbonato / Buffer)',
                formulaFactor: 10.0, // 10 mL / 100L = +1.0 dKH
                instructions: 'Dosar no sump com circulação rápida pela manhã.'
            },
            calcium: {
                name: 'Solução Cálcio Personalizada (Cloreto de Cálcio)',
                formulaFactor: 70.0, // 10 mL / 100L = +7.0 ppm Ca
                instructions: 'Dosar com intervalo de pelo menos 30 a 60 minutos do componente KH.'
            },
            magnesium: {
                name: 'Solução Magnésio Personalizada (Cloreto/Sulfato)',
                formulaFactor: 12.0, // 10 mL / 100L = +1.2 ppm Mg
                instructions: 'Corrija o magnésio junto ou antes do cálcio para manter o equilíbrio iônico.'
            }
        },
        maintenanceSuggestedMlPer100L: 5
    }
]

export const BALLING_BRANDS: BallingBrand[] = DEFAULT_BALLING_BRANDS

export const BALLING_CUSTOM_STORAGE_KEY = 'bamba_aqua_balling_custom_brands_v1'
export const API_BALLING_KEY = 'BALLING_FORMULAS'

export function getStoredBallingBrands(): BallingBrand[] {
    try {
        const raw = localStorage.getItem(BALLING_CUSTOM_STORAGE_KEY)
        if (raw) {
            const parsed = JSON.parse(raw) as BallingBrand[]
            if (Array.isArray(parsed) && parsed.length > 0) {
                const map = new Map<string, BallingBrand>()
                DEFAULT_BALLING_BRANDS.forEach((b) => map.set(b.id, b))
                parsed.forEach((b) => map.set(b.id, b))
                return Array.from(map.values())
            }
        }
    } catch (err) {
        console.warn('Erro ao carregar fórmulas salvas do Balling:', err)
    }
    return DEFAULT_BALLING_BRANDS
}

export async function fetchBallingBrands(): Promise<BallingBrand[]> {
    try {
        const response = await api.get<{key: string; value: string}>(`/settings/${API_BALLING_KEY}`)
        if (response.data && response.data.value) {
            localStorage.setItem(BALLING_CUSTOM_STORAGE_KEY, response.data.value)
        }
    } catch {
        // Fallback gracioso para local
    }
    return getStoredBallingBrands()
}

export function saveBallingBrandConfig(brand: BallingBrand): BallingBrand[] {
    const list = getStoredBallingBrands()
    const index = list.findIndex((b) => b.id === brand.id)
    let nextList: BallingBrand[]
    if (index >= 0) {
        nextList = [...list]
        nextList[index] = brand
    } else {
        nextList = [...list, brand]
    }
    try {
        const json = JSON.stringify(nextList)
        localStorage.setItem(BALLING_CUSTOM_STORAGE_KEY, json)
        api.put(`/settings/${API_BALLING_KEY}`, { value: json }).catch(() => {})
    } catch (err) {
        console.error('Erro ao salvar fórmula personalizada do Balling:', err)
    }
    return nextList
}

export function deleteCustomBallingBrand(brandId: string): BallingBrand[] {
    if (DEFAULT_BALLING_BRANDS.some((b) => b.id === brandId)) {
        return getStoredBallingBrands()
    }
    const list = getStoredBallingBrands().filter((b) => b.id !== brandId)
    try {
        const json = JSON.stringify(list)
        localStorage.setItem(BALLING_CUSTOM_STORAGE_KEY, json)
        api.put(`/settings/${API_BALLING_KEY}`, { value: json }).catch(() => {})
    } catch (err) {
        console.error('Erro ao excluir fórmula do Balling:', err)
    }
    return list
}

export function resetBallingBrandConfig(brandId: string): BallingBrand[] {
    const defaultBrand = DEFAULT_BALLING_BRANDS.find((b) => b.id === brandId)
    if (!defaultBrand) return getStoredBallingBrands()
    return saveBallingBrandConfig(defaultBrand)
}

export function resetAllBallingBrands(): BallingBrand[] {
    try {
        localStorage.removeItem(BALLING_CUSTOM_STORAGE_KEY)
        api.put(`/settings/${API_BALLING_KEY}`, { value: JSON.stringify(DEFAULT_BALLING_BRANDS) }).catch(() => {})
    } catch {
        // Ignora falhas de armazenamento local
    }
    return DEFAULT_BALLING_BRANDS
}

// Parâmetros de segurança e limites máximos diários para proteger corais SPS/LPS sensíveis
export const CORAL_SAFETY_LIMITS = {
    MAX_KH_INCREASE_PER_DAY: 1.4, // dKH por dia (limite para evitar necrose RTN)
    MAX_CA_INCREASE_PER_DAY: 20.0, // ppm por dia
    MAX_MG_INCREASE_PER_DAY: 35.0 // ppm por dia
}

// Parâmetros ideais padrão de recife marinho
export const DEFAULT_REEF_TARGETS = {
    kh: 8.3, // dKH
    calcium: 430, // ppm
    magnesium: 1320 // ppm
}

export interface BallingCalculationResult {
    brand: BallingBrand
    aquariumVolumeLiters: number
    measured: {
        kh?: number
        calcium?: number
        magnesium?: number
    }
    targets: {
        kh: number
        calcium: number
        magnesium: number
    }
    khPlan?: {
        componentName: string
        delta: number
        totalDoseMl: number
        daysRecommended: number
        dailyDoseMl: number
        instructions: string
    }
    calciumPlan?: {
        componentName: string
        delta: number
        totalDoseMl: number
        daysRecommended: number
        dailyDoseMl: number
        instructions: string
    }
    magnesiumPlan?: {
        componentName: string
        delta: number
        totalDoseMl: number
        daysRecommended: number
        dailyDoseMl: number
        instructions: string
    }
    monoPlan?: {
        componentName: string
        deltaKh: number
        deltaCa: number
        totalDoseMl: number
        daysRecommended: number
        dailyDoseMl: number
        instructions: string
    }
    maintenanceSuggestedDailyMl: number
}

export function calculateBallingDosage(
    brandId: string,
    volumeLiters: number,
    measured: {
        kh?: number | null
        calcium?: number | null
        magnesium?: number | null
    },
    targets: {
        kh?: number
        calcium?: number
        magnesium?: number
    } = DEFAULT_REEF_TARGETS,
    customBrandsList?: BallingBrand[]
): BallingCalculationResult | null {
    const availableBrands = customBrandsList && customBrandsList.length > 0
        ? customBrandsList
        : getStoredBallingBrands()
    const brand = availableBrands.find((b) => b.id === brandId) || availableBrands[0]
    const effectiveVolume = Math.max(1, volumeLiters)

    const targetKh = targets.kh ?? DEFAULT_REEF_TARGETS.kh
    const targetCa = targets.calcium ?? DEFAULT_REEF_TARGETS.calcium
    const targetMg = targets.magnesium ?? DEFAULT_REEF_TARGETS.magnesium

    const curKh = measured.kh !== undefined && measured.kh !== null ? Number(measured.kh) : undefined
    const curCa = measured.calcium !== undefined && measured.calcium !== null ? Number(measured.calcium) : undefined
    const curMg = measured.magnesium !== undefined && measured.magnesium !== null ? Number(measured.magnesium) : undefined

    const deltaKh = curKh !== undefined ? Number(Math.max(0, targetKh - curKh).toFixed(2)) : 0
    const deltaCa = curCa !== undefined ? Number(Math.max(0, targetCa - curCa).toFixed(1)) : 0
    const deltaMg = curMg !== undefined ? Number(Math.max(0, targetMg - curMg).toFixed(1)) : 0

    const maintenanceSuggestedDailyMl = Number(
        ((effectiveVolume / 100) * brand.maintenanceSuggestedMlPer100L).toFixed(1)
    )

    const result: BallingCalculationResult = {
        brand,
        aquariumVolumeLiters: effectiveVolume,
        measured: {kh: curKh, calcium: curCa, magnesium: curMg},
        targets: {kh: targetKh, calcium: targetCa, magnesium: targetMg},
        maintenanceSuggestedDailyMl
    }

    if (brand.isMonocomponent && brand.components.mono) {
        const mono = brand.components.mono
        // Para monocomponente, calculamos a dose baseada no KH (parâmetro limitante) ou Ca se KH não precisar de ajuste
        if (deltaKh > 0 || deltaCa > 0) {
            const rawDoseByKh = deltaKh > 0 ? (deltaKh * effectiveVolume) / Math.max(0.1, mono.formulaFactorKh) : 0
            const rawDoseByCa = deltaKh === 0 && deltaCa > 0 ? (deltaCa * effectiveVolume) / Math.max(0.1, mono.formulaFactorCa) : 0
            const rawTotalDose = rawDoseByKh > 0 ? rawDoseByKh : rawDoseByCa
            const totalDoseMl = Number(rawTotalDose.toFixed(1))
            const daysByKh = deltaKh > 0 ? Math.ceil(deltaKh / CORAL_SAFETY_LIMITS.MAX_KH_INCREASE_PER_DAY) : 1
            const daysByCa = deltaCa > 0 ? Math.ceil(deltaCa / CORAL_SAFETY_LIMITS.MAX_CA_INCREASE_PER_DAY) : 1
            const daysRecommended = Math.max(1, deltaKh > 0 ? daysByKh : daysByCa)
            const dailyDoseMl = Number((rawTotalDose / daysRecommended).toFixed(1))

            if (totalDoseMl > 0) {
                result.monoPlan = {
                    componentName: mono.name,
                    deltaKh,
                    deltaCa,
                    totalDoseMl,
                    daysRecommended,
                    dailyDoseMl,
                    instructions: mono.instructions
                }
            }
        }
        return result
    }

    // KH Component
    if (brand.components.kh && curKh !== undefined && deltaKh > 0) {
        const totalDose = (deltaKh * effectiveVolume) / Math.max(0.1, brand.components.kh.formulaFactor)
        const days = Math.max(1, Math.ceil(deltaKh / CORAL_SAFETY_LIMITS.MAX_KH_INCREASE_PER_DAY))
        result.khPlan = {
            componentName: brand.components.kh.name,
            delta: deltaKh,
            totalDoseMl: Number(totalDose.toFixed(1)),
            daysRecommended: days,
            dailyDoseMl: Number((totalDose / days).toFixed(1)),
            instructions: brand.components.kh.instructions
        }
    }

    // Calcium Component
    if (brand.components.calcium && curCa !== undefined && deltaCa > 0) {
        const totalDose = (deltaCa * effectiveVolume) / Math.max(0.1, brand.components.calcium.formulaFactor)
        const days = Math.max(1, Math.ceil(deltaCa / CORAL_SAFETY_LIMITS.MAX_CA_INCREASE_PER_DAY))
        result.calciumPlan = {
            componentName: brand.components.calcium.name,
            delta: deltaCa,
            totalDoseMl: Number(totalDose.toFixed(1)),
            daysRecommended: days,
            dailyDoseMl: Number((totalDose / days).toFixed(1)),
            instructions: brand.components.calcium.instructions
        }
    }

    // Magnesium Component
    if (brand.components.magnesium && curMg !== undefined && deltaMg > 0) {
        const totalDose = (deltaMg * effectiveVolume) / Math.max(0.1, brand.components.magnesium.formulaFactor)
        const days = Math.max(1, Math.ceil(deltaMg / CORAL_SAFETY_LIMITS.MAX_MG_INCREASE_PER_DAY))
        result.magnesiumPlan = {
            componentName: brand.components.magnesium.name,
            delta: deltaMg,
            totalDoseMl: Number(totalDose.toFixed(1)),
            daysRecommended: days,
            dailyDoseMl: Number((totalDose / days).toFixed(1)),
            instructions: brand.components.magnesium.instructions
        }
    }

    return result
}

export function formatBallingWhatsAppPrescription(
    customerName: string,
    aquariumName: string,
    testDate: string,
    calc: BallingCalculationResult,
    customIntro?: string
): string {
    const lines: string[] = []

    if (customIntro && customIntro.trim()) {
        const renderedIntro = customIntro
            .replace('{MARCA}', calc.brand.name)
            .replace('{CLIENTE}', customerName)
            .replace('{AQUARIO}', aquariumName)
            .replace('{VOLUME}', String(calc.aquariumVolumeLiters))
        lines.push(renderedIntro.trim())
    } else {
        lines.push('🌊 *RECEITUÁRIO BALLING - BAMBA AQUA* 🌊')
        lines.push(`🧪 *Sistema Utilizado:* ${calc.brand.name}`)
    }

    lines.push(`👤 *Cliente:* ${customerName}`)
    lines.push(`🐠 *Aquário:* ${aquariumName} (${calc.aquariumVolumeLiters} Litros)`)
    if (testDate) lines.push(`📅 *Data da Análise:* ${testDate}`)
    lines.push('')

    // 📋 TABELA RÁPIDA E DIRETA DE APLICAÇÃO (Destaque Limpo)
    lines.push('📋 *TABELA DE APLICAÇÃO DIRETA:*')
    lines.push('───────────────────────────────')

    let hasAnyTreatment = false

    if (calc.monoPlan) {
        hasAnyTreatment = true
        lines.push(`• *${calc.monoPlan.componentName}:* ${calc.monoPlan.dailyDoseMl} mL/dia ➔ durante ${calc.monoPlan.daysRecommended} dia(s) (Total: ${calc.monoPlan.totalDoseMl} mL)`)
    }
    if (calc.calciumPlan) {
        hasAnyTreatment = true
        lines.push(`• *Cálcio (Ca):* ${calc.calciumPlan.dailyDoseMl} mL/dia ➔ durante ${calc.calciumPlan.daysRecommended} dia(s) (Total: ${calc.calciumPlan.totalDoseMl} mL)`)
    }
    if (calc.khPlan) {
        hasAnyTreatment = true
        lines.push(`• *Reserva / KH:* ${calc.khPlan.dailyDoseMl} mL/dia ➔ durante ${calc.khPlan.daysRecommended} dia(s) (Total: ${calc.khPlan.totalDoseMl} mL)`)
    }
    if (calc.magnesiumPlan) {
        hasAnyTreatment = true
        lines.push(`• *Magnésio (Mg):* ${calc.magnesiumPlan.dailyDoseMl} mL/dia ➔ durante ${calc.magnesiumPlan.daysRecommended} dia(s) (Total: ${calc.magnesiumPlan.totalDoseMl} mL)`)
    }

    if (!hasAnyTreatment) {
        lines.push('🎉 *Parâmetros Equilibrados! Nenhuma dosagem corretiva necessária.*')
    }

    lines.push(`🔄 *Manutenção Contínua Estimada:* ~${calc.maintenanceSuggestedDailyMl} mL/dia de cada componente.`)
    lines.push('───────────────────────────────')
    lines.push('')

    // Detalhes dos Parâmetros e Instruções
    lines.push('📊 *PARÂMETROS MEDIDOS vs META:*')
    if (calc.measured.kh !== undefined) {
        const diffKh = (calc.targets.kh - calc.measured.kh).toFixed(1)
        const sign = Number(diffKh) > 0 ? `+${diffKh}` : diffKh
        lines.push(`• KH: ${calc.measured.kh} dKH ➔ Meta: ${calc.targets.kh} dKH (${sign} dKH)`)
    }
    if (calc.measured.calcium !== undefined) {
        const diffCa = Math.round(calc.targets.calcium - calc.measured.calcium)
        const sign = diffCa > 0 ? `+${diffCa}` : `${diffCa}`
        lines.push(`• Cálcio: ${calc.measured.calcium} ppm ➔ Meta: ${calc.targets.calcium} ppm (${sign} ppm)`)
    }
    if (calc.measured.magnesium !== undefined) {
        const diffMg = Math.round(calc.targets.magnesium - calc.measured.magnesium)
        const sign = diffMg > 0 ? `+${diffMg}` : `${diffMg}`
        lines.push(`• Magnésio: ${calc.measured.magnesium} ppm ➔ Meta: ${calc.targets.magnesium} ppm (${sign} ppm)`)
    }

    lines.push('')
    lines.push('⚠️ *Orientações:*')
    lines.push('• Dosar preferencialmente em local de boa circulação (sump).')
    lines.push('• Intervalo de 30 a 60 min entre Cálcio e KH para evitar precipitação.')
    lines.push('')
    lines.push('🪸 *Bamba Aquários* - Cuidando do seu pedaço de oceano!')

    return lines.join('\n')
}
