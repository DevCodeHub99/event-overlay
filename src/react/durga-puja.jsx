import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/durga-puja.js';

export function DurgaPujaOverlay({ active = true, enableDhak = true, enableFlowers = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'durga-puja', eventOptions: { enableDhak, enableFlowers },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableDhak, enableFlowers, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default DurgaPujaOverlay;
