import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/new-years-eve.js';

export function NewYearsEveOverlay({ active = true, enableClock = true, enableConfetti = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'new-years-eve', eventOptions: { enableClock, enableConfetti },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableClock, enableConfetti, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default NewYearsEveOverlay;
