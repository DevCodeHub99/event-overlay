import { useEffect, useRef } from 'react';
import { EventOverlayEngine } from './index.js';

export function ChristmasOverlay({
    zIndex = 99999,
    opacity = 0.95,
    enableSnow = true,
    snowCount = 90,
    snowSpeed = 1,
    wind = 0.25,
    enableLights = true,
    enableTree = true,
    enableBursts = true,
    colors,
    duration = 0,
    container,
    showControls = true,
    controlPosition = 'bottom-right',
    persistPreference = true,
    respectReducedMotion = true,
    onToggle,
    onDismiss,
    active = true
} = {}) {
    const engineRef = useRef(null);

    useEffect(() => {
        if (!active) return;

        engineRef.current = new EventOverlayEngine({
            event: 'christmas',
            zIndex,
            opacity,
            duration,
            container,
            showControls,
            controlPosition,
            persistPreference,
            respectReducedMotion,
            onToggle,
            onDismiss,
            eventOptions: {
                enableSnow,
                snowCount,
                snowSpeed,
                wind,
                enableLights,
                enableTree,
                enableBursts,
                colors
            }
        });
        engineRef.current.start();

        return () => {
            if (engineRef.current) {
                engineRef.current.stop();
                engineRef.current = null;
            }
        };
    }, [
        active,
        zIndex,
        opacity,
        enableSnow,
        snowCount,
        snowSpeed,
        wind,
        enableLights,
        enableTree,
        enableBursts,
        colors,
        duration,
        container,
        showControls,
        controlPosition,
        persistPreference,
        respectReducedMotion
    ]);

    return null;
}

export default ChristmasOverlay;
