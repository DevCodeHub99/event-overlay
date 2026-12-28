import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/pongal.js';

export function PongalOverlay({ active = true, enablePot = true, enableSugarcane = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'pongal', eventOptions: { enablePot, enableSugarcane },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enablePot, enableSugarcane, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default PongalOverlay;
