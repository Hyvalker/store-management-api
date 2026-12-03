import React, { useLayoutEffect, useRef } from 'react'
import JsBarcode from 'jsbarcode'

interface BarcodeSvgProps {
    value: string
    format?: 'EAN13' | 'CODE128' | 'auto'
    width?: number
    height?: number
    displayValue?: boolean
    fontSize?: number
    margin?: number
    className?: string
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
    value,
    format = 'auto',
    width = 1.5,
    height = 40,
    displayValue = true,
    fontSize = 11,
    margin = 5,
    className = '',
}) => {
    const svgRef = useRef<SVGSVGElement | null>(null)

    useLayoutEffect(() => {
        if (!svgRef.current || !value || !value.trim()) return

        // Limpa filhos anteriores para garantir renderização limpa
        while (svgRef.current.firstChild) {
            svgRef.current.removeChild(svgRef.current.firstChild)
        }

        const trimmed = value.trim()
        let resolvedFormat = format

        if (resolvedFormat === 'auto') {
            // EAN-13 deve ter exatamente 13 dígitos numéricos
            if (/^\d{13}$/.test(trimmed)) {
                resolvedFormat = 'EAN13'
            } else {
                resolvedFormat = 'CODE128'
            }
        }

        try {
            JsBarcode(svgRef.current, trimmed, {
                format: resolvedFormat,
                width,
                height,
                displayValue,
                font: 'monospace',
                fontSize,
                textMargin: 2,
                margin,
                lineColor: '#000000',
                background: '#ffffff',
            })
        } catch {
            // Fallback robusto para CODE128 caso o checksum EAN-13 falhe
            try {
                if (svgRef.current) {
                    while (svgRef.current.firstChild) {
                        svgRef.current.removeChild(svgRef.current.firstChild)
                    }
                    JsBarcode(svgRef.current, trimmed, {
                        format: 'CODE128',
                        width,
                        height,
                        displayValue,
                        font: 'monospace',
                        fontSize,
                        textMargin: 2,
                        margin,
                        lineColor: '#000000',
                        background: '#ffffff',
                    })
                }
            } catch {
                // Se falhar completamente, mantém o SVG limpo
            }
        }
    }, [value, format, width, height, displayValue, fontSize, margin])

    if (!value || !value.trim()) {
        return (
            <div className="text-[10px] text-slate-400 font-mono italic">
                Sem código de barras
            </div>
        )
    }

    return (
        <svg
            ref={svgRef}
            className={`max-w-full block mx-auto ${className}`}
        />
    )
}

export default BarcodeSvg
