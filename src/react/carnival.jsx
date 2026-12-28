import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/carnival.js';

export function CarnivalOverlay({ active = true, enableMasks = true, enableStreamers = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'carnival', eventOptions: { enableMasks, enableStreamers },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableMasks, enableStreamers, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default CarnivalOverlay;
