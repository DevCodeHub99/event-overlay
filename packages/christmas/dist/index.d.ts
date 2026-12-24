import type { FC } from 'react';

export interface ColorRGB {
    r: number;
    g: number;
    b: number;
}

export interface ChristmasOptions {
    zIndex?: number;
    opacity?: number;
    duration?: number;
    container?: string;
    enableSnow?: boolean;
    snowCount?: number;
    snowSpeed?: number;
    wind?: number;
    enableLights?: boolean;
    enableTree?: boolean;
    enableBursts?: boolean;
    colors?: ColorRGB[];
    showControls?: boolean;
    controlPosition?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    persistPreference?: boolean;
    respectReducedMotion?: boolean;
    onToggle?: (paused: boolean) => void;
    onDismiss?: () => void;
}

export interface ChristmasOverlayProps extends ChristmasOptions {
    active?: boolean;
}

export declare const version: string;
export declare const CHRISTMAS_COLORS: ColorRGB[];
export declare const ChristmasEvent: any;
export declare const EventOverlayEngine: any;

export declare function start(options?: ChristmasOptions): any;
export declare function stop(): void;
export declare function pause(): void;
export declare function resume(): void;
export declare function togglePause(): void;
export declare function isPaused(): boolean;
export declare function dismiss(): void;
export declare function undismiss(): void;
export declare function toggle(options?: ChristmasOptions): void;
export declare function isRunning(): boolean;

export declare const ChristmasOverlay: FC<ChristmasOverlayProps>;
export default ChristmasOverlay;
