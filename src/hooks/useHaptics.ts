import { useMemo, useEffect } from 'react'
import { useFlowStore } from '../store/useFlowStore'
import { hapticService } from '../services/haptics/HapticService'

export function useHaptics() {
  const enabled = useFlowStore((state) => state.settings.hapticsEnabled)
  const intensity = useFlowStore((state) => state.settings.hapticIntensity)

  useEffect(() => {
    hapticService.configure(enabled, intensity)
  }, [enabled, intensity])

  return useMemo(
    () => ({
      isSupported: hapticService.isSupported,
      isEnabled: enabled && intensity !== 'off',
      pulse: () => hapticService.pulse(),
      tick: () => hapticService.tick(),
      confirm: () => hapticService.confirm(),
      preview: () => hapticService.preview(),
      stop: () => hapticService.stop(),
    }),
    [enabled, intensity],
  )
}
