import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/lohri.js';

export function LohriOverlay({ active = true, enableBonfire = true, enableSparks = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'lohri', eventOptions: { enableBonfire, enableSparks },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableBonfire, enableSparks, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default LohriOverlay;
