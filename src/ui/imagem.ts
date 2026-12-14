/** Reduz a foto para caber em `lado` px e salva como JPEG, para não pesar no banco. */
export async function reduzirImagem(arquivo: Blob, lado = 200, qualidade = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo)
  const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * escala)
  const h = Math.round(bitmap.height * escala)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  return new Promise((ok, erro) =>
    canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível ler a imagem'))), 'image/jpeg', qualidade),
  )
}
