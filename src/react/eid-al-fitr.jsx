import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/eid-al-fitr.js';

export function EidAlFitrOverlay({ active = true, enableCrescent = true, enableStars = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'eid-al-fitr', eventOptions: { enableCrescent, enableStars },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableCrescent, enableStars, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default EidAlFitrOverlay;
