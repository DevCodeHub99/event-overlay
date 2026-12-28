import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/easter.js';

export function EasterOverlay({ active = true, enableEggs = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'easter', eventOptions: { enableEggs },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableEggs, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default EasterOverlay;
