import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/krishna-janmashtami.js';

export function KrishnaJanmashtamiOverlay({ active = true, enableFlute = true, enableFeathers = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'krishna-janmashtami', eventOptions: { enableFlute, enableFeathers },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableFlute, enableFeathers, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default KrishnaJanmashtamiOverlay;
