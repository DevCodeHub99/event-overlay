import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/onam.js';

export function OnamOverlay({ active = true, enablePookalam = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'onam', eventOptions: { enablePookalam },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enablePookalam, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default OnamOverlay;
