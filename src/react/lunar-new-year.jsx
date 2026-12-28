import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/lunar-new-year.js';

export function LunarNewYearOverlay({ active = true, enableLanterns = true, enableEnvelopes = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'lunar-new-year', eventOptions: { enableLanterns, enableEnvelopes },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableLanterns, enableEnvelopes, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default LunarNewYearOverlay;
