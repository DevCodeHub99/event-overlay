import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/dussehra.js';

export function DussehraOverlay({ active = true, enableBow = true, enableTrails = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'dussehra', eventOptions: { enableBow, enableTrails },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableBow, enableTrails, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default DussehraOverlay;
