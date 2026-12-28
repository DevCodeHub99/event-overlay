export interface ColorRGB {
    r: number;
    g: number;
    b: number;
}

export interface EventModule {
    id: string;
    name: string;
    init?(ctx: CanvasRenderingContext2D, width: number, height: number, options?: Record<string, any>): void;
    resize?(width: number, height: number): void;
    update?(time: number, delta: number, width: number, height: number): void;
    draw(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void;
    destroy?(): void;
    triggerBurst?(x: number, y: number): number | void;
}

export interface EventOverlayOptions {
    /** Event module identifier (e.g. 'independence-day', 'holi', 'diwali', 'christmas') */
    event?: string;
    /** CSS z-index for overlay canvas (default: 99999) */
    zIndex?: number;
    /** Overall opacity of overlay, 0-1 (default: 0.95) */
    opacity?: number;
    /** Selector for container element (default: body) */
    container?: string;
    /** Auto-stop after N milliseconds (0 = infinite) */
    duration?: number;
    /** Respect user prefers-reduced-motion OS preference (default: true) */
    respectReducedMotion?: boolean;
    /** Show accessible floating pause/resume toggle control (default: true) */
    showControls?: boolean;
    /** Position of floating toggle control (default: 'bottom-right') */
    controlPosition?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    /** Remember user pause or dismiss preference across sessions (default: true) */
    persistPreference?: boolean;
    /** Callback fired when user pauses or resumes animation */
    onToggle?: (paused: boolean) => void;
    /** Callback fired when user dismisses the celebration overlay */
    onDismiss?: () => void;
    /** Specific event module customization options */
    eventOptions?: Record<string, any>;
}

export declare class EventOverlayEngine {
    constructor(options?: EventOverlayOptions);
    eventId: string;
    zIndex: number;
    opacity: number;
    showControls: boolean;
    controlPosition: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    persistPreference: boolean;
    respectReducedMotion: boolean;
    onToggle?: (paused: boolean) => void;
    onDismiss?: () => void;
    setEvent(event: string | EventModule, eventOptions?: Record<string, any>): EventOverlayEngine;
    start(): EventOverlayEngine;
    stop(): EventOverlayEngine;
    pause(): EventOverlayEngine;
    resume(): EventOverlayEngine;
    togglePause(): EventOverlayEngine;
    dismiss(): EventOverlayEngine;
    undismiss(): EventOverlayEngine;
    isRunning(): boolean;
    isPaused(): boolean;
    isDismissed(): boolean;
    toggle(): EventOverlayEngine;
}


export interface HalloweenOptions extends Omit<EventOverlayOptions, 'event' | 'eventOptions'> {
    enableBats?: boolean;
    enablePumpkins?: boolean;
}
export declare const HalloweenEvent: EventModule;
export declare function start(options?: HalloweenOptions): EventOverlayEngine;
export declare function toggle(options?: HalloweenOptions): void;
export declare function stop(): void;
export declare function pause(): void;
export declare function resume(): void;
export declare function togglePause(): void;
export declare function isPaused(): boolean;
export declare function isRunning(): boolean;
export declare function dismiss(): void;
export declare function undismiss(): void;
declare const HalloweenOverlay: {
    version: string;
    HalloweenEvent: typeof HalloweenEvent;
    EventOverlayEngine: typeof EventOverlayEngine;
    start: typeof start;
    toggle: typeof toggle;
    stop: typeof stop;
    pause: typeof pause;
    resume: typeof resume;
    togglePause: typeof togglePause;
    isPaused: typeof isPaused;
    isRunning: typeof isRunning;
    dismiss: typeof dismiss;
    undismiss: typeof undismiss;
};
export default HalloweenOverlay;
