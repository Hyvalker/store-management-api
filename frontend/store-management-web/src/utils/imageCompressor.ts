/**
 * Utilitário de compressão e redimensionamento automático de imagens no cliente (navegador).
 * 
 * Evita o envio de arquivos brutos gigantescos (15MB a 20MB) de celulares modernos,
 * redimensionando para a escala ideal de catálogo (máx 1200px) e convertendo preferencialmente
 * para o formato moderno WebP com excelente fidelidade visual.
 * Reduz fotos de 20MB para ~70KB - 180KB em milissegundos sem sobrecarregar o banco de dados.
 */
export async function compressImage(
    file: File,
    maxDimension = 1200,
    quality = 0.82
): Promise<File> {
    // Se não for imagem ou for GIF animado, não processa via canvas para preservar animações
    if (!file.type.startsWith('image/') || file.type === 'image/gif') {
        return file
    }

    return new Promise((resolve) => {
        const reader = new FileReader()

        reader.onload = (event) => {
            const img = new Image()

            img.onload = () => {
                let { width, height } = img

                // Se a imagem já for pequena (resolução e tamanho baixos em WebP), retorna o arquivo original
                if (width <= maxDimension && height <= maxDimension && file.size <= 250 * 1024 && file.type === 'image/webp') {
                    resolve(file)
                    return
                }

                // Cálculo proporcional das novas dimensões mantendo aspect ratio
                if (width > maxDimension || height > maxDimension) {
                    if (width > height) {
                        height = Math.round((height * maxDimension) / width)
                        width = maxDimension
                    } else {
                        width = Math.round((width * maxDimension) / height)
                        height = maxDimension
                    }
                }

                const canvas = document.createElement('canvas')
                canvas.width = width
                canvas.height = height

                const ctx = canvas.getContext('2d')
                if (!ctx) {
                    resolve(file)
                    return
                }

                // Interpolação bicúbica de alta qualidade
                ctx.imageSmoothingEnabled = true
                ctx.imageSmoothingQuality = 'high'
                ctx.drawImage(img, 0, 0, width, height)

                // Detecta se o navegador suporta exportação direta em WebP (97%+ dos navegadores modernos)
                let supportsWebp: boolean
                try {
                    supportsWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp')
                } catch {
                    supportsWebp = false
                }

                const outputMimeType = supportsWebp
                    ? 'image/webp'
                    : file.type === 'image/png'
                    ? 'image/png'
                    : 'image/jpeg'
                const extension = outputMimeType === 'image/webp' ? '.webp' : outputMimeType === 'image/png' ? '.png' : '.jpg'

                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            resolve(file)
                            return
                        }

                        // Garante extensão correspondente ao tipo final
                        const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name
                        const newFileName = `${baseName}${extension}`

                        const compressedFile = new File([blob], newFileName, {
                            type: outputMimeType,
                            lastModified: Date.now(),
                        })

                        resolve(compressedFile)
                    },
                    outputMimeType,
                    quality
                )
            }

            img.onerror = () => {
                // Em caso de falha de decodificação no canvas, faz fallback para o arquivo original
                resolve(file)
            }

            img.src = event.target?.result as string
        }

        reader.onerror = () => {
            resolve(file)
        }

        reader.readAsDataURL(file)
    })
}
