import { useEffect } from 'react';
import { EventOverlayEngine } from '../../dist/events/navratri.js';

export function NavratriOverlay({ active = true, enableDandiya = true, enablePatterns = true,
    opacity, duration, container, zIndex, showControls, controlPosition, persistPreference,
    respectReducedMotion, onToggle, onDismiss }) {
    useEffect(() => {
        if (!active) return;
        const engine = new EventOverlayEngine({
            event: 'navratri', eventOptions: { enableDandiya, enablePatterns },
            opacity, duration, container, zIndex, showControls, controlPosition,
            persistPreference, respectReducedMotion, onToggle, onDismiss
        });
        engine.start();
        return () => engine.stop();
    }, [active, enableDandiya, enablePatterns, opacity, duration, container, zIndex, showControls,
        controlPosition, persistPreference, respectReducedMotion, onToggle, onDismiss]);
    return null;
}
export default NavratriOverlay;
