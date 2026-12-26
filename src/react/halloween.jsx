import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/halloween.js';

export function HalloweenOverlay({ active = true, enableBats = true, enablePumpkins = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'halloween', eventOptions: { enableBats, enablePumpkins },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableBats, enablePumpkins, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default HalloweenOverlay;
