import { useEffect, useState } from 'react'

export function useObjectUrl(blob?: Blob): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) {
      // sincroniza com um recurso externo (object URL), que precisa ser liberado
      // oxlint-disable-next-line react/set-state-in-effect
      setUrl(undefined)
      return
    }
    const u = URL.createObjectURL(blob)
    // oxlint-disable-next-line react/set-state-in-effect
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}
