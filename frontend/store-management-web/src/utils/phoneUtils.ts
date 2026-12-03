/**
 * Utilitários para Máscara, Validação e Normalização de Telefones Brasileiros.
 * Padrão celular: (DDD) 9XXXX-XXXX (11 dígitos)
 * Padrão fixo:    (DDD) XXXX-XXXX (10 dígitos)
 */

export const VALID_BRAZILIAN_DDDS = new Set([
    '11', '12', '13', '14', '15', '16', '17', '18', '19', // SP
    '21', '22', '24',                                     // RJ
    '27', '28',                                           // ES
    '31', '32', '33', '34', '35', '37', '38',             // MG
    '41', '42', '43', '44', '45', '46',                   // PR
    '47', '48', '49',                                     // SC
    '51', '53', '54', '55',                               // RS
    '61',                                                 // DF
    '62', '64',                                           // GO
    '63',                                                 // TO
    '65', '66',                                           // MT
    '67',                                                 // MS
    '68',                                                 // AC
    '69',                                                 // RO
    '71', '73', '74', '75', '77',                         // BA
    '79',                                                 // SE
    '81', '87',                                           // PE
    '82',                                                 // AL
    '83',                                                 // PB
    '84',                                                 // RN
    '85', '88',                                           // CE
    '86', '89',                                           // PI
    '91', '93', '94',                                     // PA
    '92', '97',                                           // AM
    '95',                                                 // RR
    '96',                                                 // AP
    '98', '99',                                           // MA
])

/**
 * Remove qualquer caractere não numérico, mantendo apenas dígitos.
 */
export function normalizePhone(value: string | null | undefined): string {
    if (!value) return ''
    return value.replace(/\D/g, '')
}

/**
 * Aplica máscara progressiva enquanto o usuário digita.
 * Aceita no máximo 11 dígitos.
 * - 1 dígito: (1
 * - 2 dígitos: (11
 * - 3 a 7 dígitos (celular): (11) 98765
 * - 8 a 11 dígitos (celular): (11) 98765-4321
 * - fixo (10 dígitos): (11) 3456-7890
 */
export function maskBrazilianPhone(value: string | null | undefined): string {
    if (!value) return ''
    const digits = normalizePhone(value).slice(0, 11)
    if (digits.length === 0) return ''

    // Apenas 1 ou 2 dígitos (DDD sendo digitado)
    if (digits.length <= 2) {
        return `(${digits}`
    }

    const ddd = digits.slice(0, 2)
    const rest = digits.slice(2)

    // Se o terceiro dígito for 9 (celular com 11 dígitos esperado)
    if (rest.startsWith('9')) {
        if (rest.length <= 5) {
            return `(${ddd}) ${rest}`
        }
        return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5, 9)}`
    }

    // Telefone fixo (ou outro padrão)
    if (rest.length <= 4) {
        return `(${ddd}) ${rest}`
    }
    return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4, 8)}`
}

/**
 * Formata um número salvo (apenas dígitos ou com máscara antiga) para exibição consistente.
 */
export function formatBrazilianPhone(value: string | null | undefined): string {
    if (!value) return ''
    const digits = normalizePhone(value)
    if (digits.length === 11) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
    }
    if (digits.length === 10) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6, 10)}`
    }
    // Caso tenha outro tamanho, aplica a máscara padrão
    return maskBrazilianPhone(digits)
}

export interface PhoneValidationResult {
    valid: boolean
    error?: string
}

/**
 * Validação rigorosa de telefone brasileiro:
 * - Valida se contém 10 ou 11 dígitos;
 * - Valida se o DDD pertence à lista oficial da Anatel;
 * - Valida se celulares de 11 dígitos iniciam com o dígito 9;
 * - Rejeita números com todos os dígitos idênticos (ex: 11111111111).
 */
export function validateBrazilianPhone(
    value: string | null | undefined,
    required: boolean = false
): PhoneValidationResult {
    const raw = normalizePhone(value)

    if (!raw) {
        if (required) {
            return { valid: false, error: 'O número de telefone/WhatsApp é obrigatório.' }
        }
        return { valid: true }
    }

    // Rejeita sequências repetidas como 11111111111, 00000000000
    if (/^(\d)\1+$/.test(raw)) {
        return { valid: false, error: 'Número de telefone inválido (dígitos repetidos).' }
    }

    if (raw.length < 10 || raw.length > 11) {
        return {
            valid: false,
            error: `O telefone deve conter DDD + número completo (10 ou 11 dígitos). Você digitou ${raw.length} dígitos.`
        }
    }

    const ddd = raw.slice(0, 2)
    if (!VALID_BRAZILIAN_DDDS.has(ddd)) {
        return {
            valid: false,
            error: `O DDD "${ddd}" não é um DDD brasileiro válido. Use um DDD oficial (ex: 21, 22, 11, etc.).`
        }
    }

    // Celular (11 dígitos): terceiro dígito obrigatoriamente 9
    if (raw.length === 11) {
        const ninthDigit = raw[2]
        if (ninthDigit !== '9') {
            return {
                valid: false,
                error: 'Celulares com 11 dígitos devem conter o dígito 9 após o DDD: (DD) 9XXXX-XXXX.'
            }
        }
    }

    return { valid: true }
}

/**
 * Manipulador de teclado que bloqueia caracteres não numéricos diretamente na digitação.
 */
export function handlePhoneKeyDown(e: React.KeyboardEvent<HTMLInputElement>): void {
    // Permite teclas de navegação e controle
    const allowedSpecialKeys = [
        'Backspace',
        'Delete',
        'Tab',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
        'Enter',
    ]

    if (allowedSpecialKeys.includes(e.key) || e.ctrlKey || e.metaKey) {
        return
    }

    // Se a tecla pressionada não for um número de 0 a 9, bloqueia
    if (!/^[0-9]$/.test(e.key)) {
        e.preventDefault()
    }
}
