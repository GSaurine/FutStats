import { useEffect, useState } from 'react'

/** Hora atual que se atualiza sozinha enquanto `ativo`, para o cronômetro. */
export function useAgora(ativo: boolean): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (!ativo) return
    const t = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(t)
  }, [ativo])
  return agora
}

/** Mantém a tela do celular acesa enquanto `ativo` (onde o navegador permitir). */
export function useTelaAcesa(ativo: boolean) {
  useEffect(() => {
    if (!ativo || !('wakeLock' in navigator)) return
    let trava: WakeLockSentinel | undefined
    let vivo = true
    const pedir = async () => {
      try {
        const t = await navigator.wakeLock.request('screen')
        if (vivo) trava = t
        else void t.release()
      } catch {
        // bateria fraca ou navegador sem permissão: segue sem travar a tela
      }
    }
    // o Android solta a trava quando o app vai para segundo plano; pede de novo ao voltar
    const aoVoltar = () => document.visibilityState === 'visible' && void pedir()
    void pedir()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      vivo = false
      document.removeEventListener('visibilitychange', aoVoltar)
      void trava?.release()
    }
  }, [ativo])
}
