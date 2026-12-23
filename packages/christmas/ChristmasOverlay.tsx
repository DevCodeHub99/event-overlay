'use client';

import { useEffect, useRef } from 'react';
import type { FC } from 'react';
import { EventOverlayEngine, registerEvent } from '../../src/core/engine.js';
import { ChristmasEvent } from '../../src/events/christmas.js';

registerEvent(ChristmasEvent);

export interface ChristmasColor {
    r: number;
    g: number;
    b: number;
}

export interface ChristmasOverlayProps {
    zIndex?: number;
    opacity?: number;
    enableSnow?: boolean;
    snowCount?: number;
    snowSpeed?: number;
    wind?: number;
    enableLights?: boolean;
    enableTree?: boolean;
    enableBursts?: boolean;
    colors?: ChristmasColor[];
    duration?: number;
    container?: string;
    showControls?: boolean;
    controlPosition?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    persistPreference?: boolean;
    respectReducedMotion?: boolean;
    onToggle?: (paused: boolean) => void;
    onDismiss?: () => void;
    active?: boolean;
}

export const ChristmasOverlay: FC<ChristmasOverlayProps> = ({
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
}) => {
    const engineRef = useRef<EventOverlayEngine | null>(null);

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
};

export default ChristmasOverlay;
