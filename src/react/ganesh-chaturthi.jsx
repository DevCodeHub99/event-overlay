import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/ganesh-chaturthi.js';

export function GaneshChaturthiOverlay({ active = true, enableModaks = true, enableMarigolds = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'ganesh-chaturthi', eventOptions: { enableModaks, enableMarigolds },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableModaks, enableMarigolds, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default GaneshChaturthiOverlay;
