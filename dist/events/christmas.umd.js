/**
 * 🎄 @event-overlay/christmas v1.1.0 — Standalone UMD
 * @license MIT
 */
(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.ChristmasOverlay = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

/**
 * 🎄 @event-overlay/christmas v1.1.0
 * @license MIT
 */

// ─── UTILS ───
/**
 * 🛠️ Shared Core Utilities for Event Overlay
 * Zero external dependencies.
 *
 * @module event-overlay/core/utils
 */

/**
 * Filter an array in-place without heap allocations.
 * @param {Array} arr
 * @param {Function} predicate
 */
function filterInPlace(arr, predicate) {
    let writeIdx = 0;
    for (let readIdx = 0; readIdx < arr.length; readIdx++) {
        if (predicate(arr[readIdx])) {
            arr[writeIdx++] = arr[readIdx];
        }
    }
    arr.length = writeIdx;
}

/**
 * Generate a random number within [min, max).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * Safe calculation of devicePixelRatio capped at 2 to avoid memory blowup on 3x/4x screens.
 * @returns {number}
 */
function getSafeDPR() {
    if (typeof window === 'undefined') return 1;
    return Math.min(window.devicePixelRatio || 1, 2);
}

/**
 * Detect user's reduced motion OS preference for accessibility (WCAG 2.3.3).
 * @returns {boolean}
 */
function prefersReducedMotion() {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Step particle physics in-place (velocity integration with friction and gravity).
 * @param {Object} p - Particle with x, y, vx, vy, life
 * @param {number} gravity
 * @param {number} friction
 */
function stepParticle(p, gravity, friction) {
    p.vx *= friction;
    p.vy = (p.vy + gravity) * friction;
    p.x += p.vx;
    p.y += p.vy;
    p.life++;
}

/**
 * Clamp a number between min and max.
 * @param {number} val
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

/**
 * Linear interpolation between a and b.
 * @param {number} a
 * @param {number} b
 * @param {number} t
 * @returns {number}
 */
function lerp(a, b, t) {
    return a + (b - a) * t;
}

/**
 * Convert hex color string to RGB object.
 * @param {string} hex
 * @returns {{ r: number, g: number, b: number }}
 */
function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

/**
 * Format RGBA color string with clamped alpha.
 * @param {{ r: number, g: number, b: number }} c
 * @param {number} alpha
 * @returns {string}
 */
function rgbToString(c, alpha = 1) {
    return `rgba(${c.r},${c.g},${c.b},${clamp(alpha, 0, 1)})`;
}

function safeInt(val, min, max, fallback) {
    return typeof val === 'number' && Number.isFinite(val) ? Math.round(clamp(val, min, max)) : fallback;
}

function normalizeRgbColors(input, fallback) {
    if (!Array.isArray(input)) return fallback;
    const valid = input
        .filter((c) => c && Number.isFinite(c.r) && Number.isFinite(c.g) && Number.isFinite(c.b))
        .map((c) => ({ r: Math.round(clamp(c.r, 0, 255)), g: Math.round(clamp(c.g, 0, 255)), b: Math.round(clamp(c.b, 0, 255)) }));
    return valid.length > 0 ? valid : fallback;
}


// ─── CORE ENGINE ───
/**
 * 🎆 Event Overlay Engine — Core Kernel (Optimized)
 * Framework-agnostic, zero-dependency HTML5 Canvas engine for plug-and-play event animations.
 *
 * @module event-overlay/engine
 * @version 1.1.0
 * @license MIT
 */



// Registry for available event modules
const registeredEvents = new Map();

/**
 * Register an event module with the global registry.
 * @param {Object} module - The event module implementation
 * @param {string} module.id - Unique ID for the event (e.g., 'independence-day')
 * @param {string} module.name - Human readable name
 * @param {Function} [module.init] - Initialization hook (ctx, width, height, options)
 * @param {Function} [module.resize] - Resize hook (width, height)
 * @param {Function} module.update - Update hook (time, delta, width, height)
 * @param {Function} module.draw - Render hook (ctx, width, height, time)
 * @param {Function} [module.destroy] - Cleanup hook ()
 */
function registerEvent(module) {
    if (!module || !module.id) {
        throw new Error('[EventOverlay] Event module must have a valid `id` property.');
    }
    registeredEvents.set(module.id, module);
}

/**
 * Get a registered event module by ID.
 * @param {string} id
 * @returns {Object|undefined}
 */
function getRegisteredEvent(id) {
    return registeredEvents.get(id);
}

/**
 * List all registered event IDs.
 * @returns {string[]}
 */
function getRegisteredEventIds() {
    return Array.from(registeredEvents.keys());
}

let instanceCounter = 0;

/**
 * Controller class that manages canvas creation, animation loop, HiDPI scaling, and active event rendering.
 */
class EventOverlayEngine {
    /**
     * @param {Object} [options]
     * @param {string} [options.event='independence-day'] - Event module ID to render
     * @param {number} [options.zIndex=99999] - CSS z-index for canvas
     * @param {number} [options.opacity=0.95] - Opacity of canvas (0-1)
     * @param {string} [options.container] - CSS selector for parent element (default: body)
     * @param {number} [options.duration=0] - Auto-stop duration in ms (0 = infinite)
     * @param {boolean} [options.respectReducedMotion=true] - Scale down motion if OS requested
     * @param {boolean} [options.showControls=true] - Display floating pause/resume control button
     * @param {string} [options.controlPosition='bottom-right'] - Position of controls ('bottom-right'|'bottom-left'|'top-right'|'top-left')
     * @param {boolean} [options.persistPreference=true] - Remember user pause/dismiss choice for current session
     * @param {Function} [options.onToggle] - Callback (paused: boolean) => void
     * @param {Function} [options.onDismiss] - Callback () => void
     * @param {Object} [options.eventOptions] - Custom options passed down to the event module
     */
    constructor(options = {}) {
        this._id = ++instanceCounter;
        this.eventId = options.event || 'independence-day';
        this.zIndex = options.zIndex ?? 99999;
        this.opacity = options.opacity ?? 0.95;
        this.containerSelector = options.container || null;
        this.duration = options.duration ?? 0;
        this.respectReducedMotion = options.respectReducedMotion ?? true;
        this.showControls = options.showControls ?? true;
        this.controlPosition = options.controlPosition || 'bottom-right';
        this.persistPreference = options.persistPreference ?? true;
        this.onToggle = typeof options.onToggle === 'function' ? options.onToggle : null;
        this.onDismiss = typeof options.onDismiss === 'function' ? options.onDismiss : null;
        this.eventOptions = options.eventOptions || {};

        this._canvas = null;
        this._ctx = null;
        this._dpr = 1;
        this._animationId = null;
        this._running = false;
        this._paused = false;
        this._tabHidden = false;
        this._dismissed = false;
        this._startTime = 0;
        this._lastTime = 0;
        this._firstFrame = true;
        this._resizeHandler = null;
        this._resizeTimer = null;
        this._visibilityHandler = null;
        this._keyHandler = null;
        this._controlsEl = null;
        this._controlsContent = null;
        this._liveRegion = null;
        this._toggleBtn = null;
        this._controlDot = null;
        this._controlLabel = null;
        this._activeModule = null;

        this._width = 0;
        this._height = 0;
    }

    _getContainer() {
        if (this.containerSelector && typeof document !== 'undefined') {
            return document.querySelector(this.containerSelector) || document.body;
        }
        return typeof document !== 'undefined' ? document.body : null;
    }

    _createCanvas() {
        if (typeof document === 'undefined') return;

        const container = this._getContainer();
        if (!container) return;

        const canvas = document.createElement('canvas');
        canvas.id = `event-overlay-canvas-${this._id}`;
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = [
            'position:fixed',
            'top:0',
            'left:0',
            'width:100%',
            'height:100%',
            'pointer-events:none',
            `z-index:${this.zIndex}`,
            `opacity:${this._paused ? 0 : this.opacity}`,
            'transition:opacity 0.25s ease'
        ].join(';');

        container.appendChild(canvas);
        this._canvas = canvas;
        this._ctx = canvas.getContext('2d');
    }

    _getEventIcon() {
        if (this.eventId === 'halloween') return '🎃';
        if (this.eventId === 'new-years-eve') return '🕛';
        if (this.eventId === 'lunar-new-year') return '🏮';
        if (this.eventId === 'eid-al-fitr') return '🌙';
        if (this.eventId === 'valentines-day') return '❤️';
        if (this.eventId === 'easter') return '🥚';
        if (this.eventId === 'carnival') return '🎭';
        if (this.eventId === 'makar-sankranti') return '🪁';
        if (this.eventId === 'navratri') return '🪘';
        if (this.eventId === 'durga-puja') return '🌺';
        if (this.eventId === 'dussehra') return '🏹';
        if (this.eventId === 'ganesh-chaturthi') return '🌼';
        if (this.eventId === 'krishna-janmashtami') return '🦚';
        if (this.eventId === 'onam') return '🌸';
        if (this.eventId === 'lohri') return '🔥';
        if (this.eventId === 'pongal') return '🍯';
        if (this.eventId === 'christmas') return '🎄';
        if (this.eventId === 'diwali') return '🪔';
        if (this.eventId === 'holi') return '🎨';
        if (this.eventId === 'independence-day') return '🇮🇳';
        return '🎆';
    }

    _createControls() {
        if (!this.showControls || typeof document === 'undefined') return;
        if (this._controlsEl) return;

        const container = document.createElement('div');
        container.id = `event-overlay-controls-${this._id}`;
        container.setAttribute('role', 'region');
        container.setAttribute('aria-label', 'Celebration overlay controls');

        const posStyles = {
            'bottom-right': 'bottom:20px;right:20px;',
            'bottom-left': 'bottom:20px;left:20px;',
            'top-right': 'top:20px;right:20px;',
            'top-left': 'top:20px;left:20px;'
        };
        const posStyle = posStyles[this.controlPosition] || posStyles['bottom-right'];

        container.style.cssText = [
            'position:fixed',
            posStyle,
            `z-index:${this.zIndex + 1}`,
            'display:inline-flex',
            'align-items:center',
            'pointer-events:auto',
            'user-select:none',
            'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif'
        ].join(';');

        // Screen reader announcement region (WCAG 4.1.2 & 4.1.3)
        const liveRegion = document.createElement('div');
        liveRegion.setAttribute('aria-live', 'polite');
        liveRegion.setAttribute('aria-atomic', 'true');
        liveRegion.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;';
        container.appendChild(liveRegion);
        this._liveRegion = liveRegion;

        // Content wrapper so re-renders never detach the aria-live region
        const contentWrapper = document.createElement('div');
        contentWrapper.style.cssText = 'display:inline-flex;align-items:center;';
        container.appendChild(contentWrapper);
        this._controlsContent = contentWrapper;

        document.body.appendChild(container);
        this._controlsEl = container;

        this._renderControlsContent();

        // Keyboard listener: Escape to toggle pause/resume or un-dismiss
        this._keyHandler = (e) => {
            if (e.key === 'Escape' || e.keyCode === 27) {
                this.togglePause();
            }
        };
        window.addEventListener('keydown', this._keyHandler);
    }

    _announce(message) {
        if (this._liveRegion) {
            this._liveRegion.textContent = message;
        }
    }

    _renderControlsContent() {
        if (!this._controlsEl) return;
        const container = this._controlsContent || this._controlsEl;
        container.innerHTML = '';

        if (this._dismissed) {
            // Minimized circular launcher button
            const launcher = document.createElement('button');
            launcher.type = 'button';
            launcher.setAttribute('aria-label', 'Show celebration overlay (Press Esc)');
            launcher.title = 'Show celebration overlay (Press Esc)';
            launcher.style.cssText = [
                'width:38px',
                'height:38px',
                'border-radius:50%',
                'background:rgba(15,23,42,0.85)',
                'backdrop-filter:blur(10px)',
                '-webkit-backdrop-filter:blur(10px)',
                'border:1px solid rgba(255,255,255,0.22)',
                'box-shadow:0 4px 18px rgba(0,0,0,0.35)',
                'display:inline-flex',
                'align-items:center',
                'justify-content:center',
                'cursor:pointer',
                'font-size:17px',
                'color:#F8FAFC',
                'transition:transform 0.2s ease, border-color 0.2s ease',
                'outline:none'
            ].join(';');
            launcher.innerHTML = this._getEventIcon();

            launcher.addEventListener('mouseenter', () => {
                launcher.style.transform = 'scale(1.08)';
                launcher.style.borderColor = 'rgba(255,255,255,0.45)';
            });
            launcher.addEventListener('mouseleave', () => {
                launcher.style.transform = 'scale(1)';
                launcher.style.borderColor = 'rgba(255,255,225,0.22)';
            });
            launcher.addEventListener('click', (e) => {
                e.stopPropagation();
                this.undismiss();
            });
            launcher.addEventListener('focus', () => {
                launcher.style.outline = '2px solid #38BDF8';
                launcher.style.outlineOffset = '2px';
            });
            launcher.addEventListener('blur', () => {
                launcher.style.outline = 'none';
            });

            container.appendChild(launcher);
        } else {
            // Expanded pill container
            const pill = document.createElement('div');
            pill.style.cssText = [
                'display:inline-flex',
                'align-items:center',
                'gap:6px',
                'background:rgba(15,23,42,0.85)',
                'backdrop-filter:blur(10px)',
                '-webkit-backdrop-filter:blur(10px)',
                'border:1px solid rgba(255,255,255,0.18)',
                'border-radius:9999px',
                'padding:5px 8px 5px 12px',
                'box-shadow:0 4px 18px rgba(0,0,0,0.3)',
                'color:#F8FAFC',
                'font-size:12px',
                'font-weight:500',
                'transition:opacity 0.2s ease, transform 0.2s ease'
            ].join(';');

            // Status indicator dot
            const dot = document.createElement('span');
            dot.style.cssText = [
                'width:7px',
                'height:7px',
                'border-radius:50%',
                `background:${this._paused ? '#F59E0B' : '#10B981'}`,
                'display:inline-block',
                'transition:background 0.2s ease'
            ].join(';');
            this._controlDot = dot;

            // Toggle button
            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.setAttribute('aria-pressed', this._paused ? 'true' : 'false');
            toggleBtn.setAttribute('aria-label', this._paused ? 'Resume celebration effects (Press Esc)' : 'Pause celebration effects (Press Esc)');
            toggleBtn.style.cssText = [
                'background:transparent',
                'border:none',
                'color:#F8FAFC',
                'font-family:inherit',
                'font-size:12px',
                'font-weight:600',
                'display:inline-flex',
                'align-items:center',
                'gap:6px',
                'cursor:pointer',
                'padding:2px 4px',
                'outline:none'
            ].join(';');

            const label = document.createElement('span');
            label.textContent = this._paused ? 'Resume' : 'Pause';
            this._controlLabel = label;

            toggleBtn.appendChild(dot);
            toggleBtn.appendChild(label);

            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.togglePause();
            });
            toggleBtn.addEventListener('focus', () => {
                toggleBtn.style.outline = '2px solid #38BDF8';
                toggleBtn.style.outlineOffset = '2px';
                toggleBtn.style.borderRadius = '4px';
            });
            toggleBtn.addEventListener('blur', () => {
                toggleBtn.style.outline = 'none';
            });
            this._toggleBtn = toggleBtn;

            // Close / Dismiss button
            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.setAttribute('aria-label', 'Dismiss celebration overlay');
            closeBtn.title = 'Dismiss celebration overlay (Click icon to restore)';
            closeBtn.style.cssText = [
                'background:rgba(255,255,255,0.08)',
                'border:none',
                'color:#94A3B8',
                'font-family:inherit',
                'font-size:13px',
                'line-height:1',
                'width:20px',
                'height:20px',
                'border-radius:50%',
                'display:inline-flex',
                'align-items:center',
                'justify-content:center',
                'cursor:pointer',
                'padding:0',
                'margin-left:2px',
                'transition:color 0.15s ease, background 0.15s ease',
                'outline:none'
            ].join(';');
            closeBtn.innerHTML = '&times;';

            closeBtn.addEventListener('mouseenter', () => {
                closeBtn.style.color = '#FFFFFF';
                closeBtn.style.background = 'rgba(239,68,68,0.7)';
            });
            closeBtn.addEventListener('mouseleave', () => {
                closeBtn.style.color = '#94A3B8';
                closeBtn.style.background = 'rgba(255,255,255,0.08)';
            });
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.dismiss();
            });

            pill.appendChild(toggleBtn);
            pill.appendChild(closeBtn);
            container.appendChild(pill);
        }
    }

    _updateControlsUI() {
        if (!this._controlsEl) return;
        this._renderControlsContent();
    }

    _removeControls() {
        if (this._keyHandler && typeof window !== 'undefined') {
            window.removeEventListener('keydown', this._keyHandler);
            this._keyHandler = null;
        }
        if (this._controlsEl && this._controlsEl.parentNode) {
            this._controlsEl.parentNode.removeChild(this._controlsEl);
        }
        this._controlsEl = null;
        this._controlsContent = null;
        this._liveRegion = null;
        this._toggleBtn = null;
        this._controlDot = null;
        this._controlLabel = null;
    }

    _setSize() {
        if (typeof window === 'undefined') return;
        this._width = window.innerWidth;
        this._height = window.innerHeight;
        this._dpr = getSafeDPR();

        if (this._canvas && this._ctx) {
            this._canvas.width = this._width * this._dpr;
            this._canvas.height = this._height * this._dpr;
            this._ctx.setTransform(1, 0, 0, 1, 0, 0);
            this._ctx.scale(this._dpr, this._dpr);
        }

        if (this._activeModule && typeof this._activeModule.resize === 'function') {
            this._activeModule.resize(this._width, this._height);
        }
    }

    _render(time) {
        if (!this._running || this._paused || this._tabHidden) return;

        if (this._firstFrame) {
            this._firstFrame = false;
            this._startTime = time;
            this._lastTime = time;
        }

        const delta = Math.min(64, time - this._lastTime);
        this._lastTime = time;

        if (this.duration > 0 && time - this._startTime > this.duration) {
            this.stop();
            return;
        }

        const ctx = this._ctx;
        const w = this._width;
        const h = this._height;

        if (ctx) {
            ctx.clearRect(0, 0, w, h);

            if (this._activeModule) {
                if (typeof this._activeModule.update === 'function') {
                    this._activeModule.update(time, delta, w, h);
                }
                if (typeof this._activeModule.draw === 'function') {
                    this._activeModule.draw(ctx, w, h, time);
                }
            }
        }

        this._animationId = requestAnimationFrame((t) => this._render(t));
    }

    /**
     * Change active event module at runtime.
     * @param {string|Object} event - Module ID or custom module object
     * @param {Object} [eventOptions] - Options for the event module
     */
    setEvent(event, eventOptions) {
        let mod = null;
        if (typeof event === 'string') {
            mod = registeredEvents.get(event);
            if (!mod) {
                console.warn(`[EventOverlay] Event module '${event}' is not registered.`);
                return this;
            }
            this.eventId = event;
        } else if (typeof event === 'object' && event.id) {
            mod = event;
            this.eventId = event.id;
        }

        if (this._activeModule && typeof this._activeModule.destroy === 'function') {
            this._activeModule.destroy();
        }

        this._activeModule = mod;
        if (eventOptions) {
            this.eventOptions = eventOptions;
        }

        if (this._activeModule && typeof this._activeModule.init === 'function' && this._ctx) {
            this._activeModule.init(this._ctx, this._width, this._height, this.eventOptions);
        }

        return this;
    }

    /**
     * Start overlay animation loop.
     * @returns {EventOverlayEngine}
     */
    start() {
        if (this._running) {
            if (this._dismissed) {
                return this.undismiss();
            }
            if (this._paused) {
                return this.resume();
            }
            return this;
        }

        // Check if user previously dismissed or paused overlay in this session
        if (this.persistPreference && typeof sessionStorage !== 'undefined') {
            try {
                if (sessionStorage.getItem('event_overlay_dismissed') === 'true') {
                    this._dismissed = true;
                    this._paused = true;
                } else if (sessionStorage.getItem('event_overlay_paused') === 'true') {
                    this._paused = true;
                }
            } catch (e) {}
        }

        // Check reduced motion preference (WCAG 2.3.3)
        if (this.respectReducedMotion && prefersReducedMotion()) {
            this.opacity = Math.min(this.opacity, 0.4);
            this.eventOptions = {
                ...this.eventOptions,
                maxJets: 0,
                maxFireworks: 0,
                maxKites: 2,
                enableFireworks: false,
                enableSpinners: false,
                maxBalloons: 3,
                maxPichkaaris: 1,
                reducedMotion: true
            };
        }

        if (!this._activeModule) {
            this.setEvent(this.eventId, this.eventOptions);
        }

        this._createCanvas();
        this._width = typeof window !== 'undefined' ? window.innerWidth : 1920;
        this._height = typeof window !== 'undefined' ? window.innerHeight : 1080;
        this._dpr = getSafeDPR();

        if (this._activeModule && typeof this._activeModule.init === 'function' && this._ctx) {
            this._activeModule.init(this._ctx, this._width, this._height, this.eventOptions);
        }

        this._setSize();
        this._createControls();

        if (typeof window !== 'undefined') {
            // Debounced resize handler
            this._resizeHandler = () => {
                clearTimeout(this._resizeTimer);
                this._resizeTimer = setTimeout(() => this._setSize(), 100);
            };
            window.addEventListener('resize', this._resizeHandler);
        }

        if (typeof document !== 'undefined') {
            // Visibility Change listener — pauses canvas loop in inactive tabs to save CPU & battery
            this._visibilityHandler = () => {
                if (document.hidden) {
                    this._tabHidden = true;
                    if (this._animationId) {
                        cancelAnimationFrame(this._animationId);
                        this._animationId = null;
                    }
                } else {
                    this._tabHidden = false;
                    // Resume only if running and not user-paused
                    if (this._running && !this._paused) {
                        this._firstFrame = true;
                        this._lastTime = performance.now();
                        if (!this._animationId) {
                            this._animationId = requestAnimationFrame((t) => this._render(t));
                        }
                    }
                }
            };
            document.addEventListener('visibilitychange', this._visibilityHandler);
        }

        this._running = true;
        this._tabHidden = false;
        this._firstFrame = true;

        if (!this._paused) {
            this._animationId = requestAnimationFrame((t) => this._render(t));
        }

        return this;
    }

    /**
     * Pause overlay animation loop.
     * @returns {EventOverlayEngine}
     */
    pause() {
        if (!this._running) return this;
        this._paused = true;
        this._announce('Celebration overlay paused');

        if (this._animationId) {
            cancelAnimationFrame(this._animationId);
            this._animationId = null;
        }

        if (this._canvas) {
            this._canvas.style.opacity = '0';
        }

        this._updateControlsUI();

        if (this.persistPreference && typeof sessionStorage !== 'undefined') {
            try {
                sessionStorage.setItem('event_overlay_paused', 'true');
            } catch (e) {}
        }

        if (typeof this.onToggle === 'function') {
            this.onToggle(true);
        }

        return this;
    }

    /**
     * Resume overlay animation loop.
     * @returns {EventOverlayEngine}
     */
    resume() {
        this._dismissed = false;
        if (!this._running) {
            return this.start();
        }

        this._paused = false;
        this._announce('Celebration overlay resumed');
        this._firstFrame = true;
        this._lastTime = performance.now();

        if (this._canvas) {
            this._canvas.style.opacity = `${this.opacity}`;
        }

        this._updateControlsUI();

        if (this.persistPreference && typeof sessionStorage !== 'undefined') {
            try {
                sessionStorage.removeItem('event_overlay_paused');
            } catch (e) {}
        }

        if (typeof this.onToggle === 'function') {
            this.onToggle(false);
        }

        if (!this._animationId && !this._tabHidden) {
            this._animationId = requestAnimationFrame((t) => this._render(t));
        }

        return this;
    }

    /**
     * Toggle pause / resume state.
     * @returns {EventOverlayEngine}
     */
    togglePause() {
        if (this._dismissed) {
            return this.undismiss();
        }
        return this._paused ? this.resume() : this.pause();
    }

    /**
     * Check if overlay is paused.
     * @returns {boolean}
     */
    isPaused() {
        return this._paused;
    }

    /**
     * Dismiss overlay to minimal launcher badge.
     * @returns {EventOverlayEngine}
     */
    dismiss() {
        this._dismissed = true;
        this._paused = true;
        this._announce('Celebration overlay minimized');

        if (this._animationId) {
            cancelAnimationFrame(this._animationId);
            this._animationId = null;
        }

        if (this._canvas) {
            this._canvas.style.opacity = '0';
        }

        if (this.persistPreference && typeof sessionStorage !== 'undefined') {
            try {
                sessionStorage.setItem('event_overlay_dismissed', 'true');
            } catch (e) {}
        }

        if (typeof this.onDismiss === 'function') {
            this.onDismiss();
        }
        if (typeof this.onToggle === 'function') {
            this.onToggle(true);
        }

        this._updateControlsUI();
        return this;
    }

    /**
     * Restore overlay from dismissed state.
     * @returns {EventOverlayEngine}
     */
    undismiss() {
        this._dismissed = false;
        if (this.persistPreference && typeof sessionStorage !== 'undefined') {
            try {
                sessionStorage.removeItem('event_overlay_dismissed');
            } catch (e) {}
        }
        this.resume();
        return this;
    }

    /**
     * Check if overlay is dismissed.
     * @returns {boolean}
     */
    isDismissed() {
        return this._dismissed;
    }

    /**
     * Stop and cleanup the overlay.
     * @returns {EventOverlayEngine}
     */
    stop() {
        this._running = false;
        this._paused = false;
        this._tabHidden = false;

        if (this._animationId) {
            cancelAnimationFrame(this._animationId);
            this._animationId = null;
        }
        if (this._resizeTimer) {
            clearTimeout(this._resizeTimer);
            this._resizeTimer = null;
        }
        if (this._resizeHandler && typeof window !== 'undefined') {
            window.removeEventListener('resize', this._resizeHandler);
            this._resizeHandler = null;
        }
        if (this._visibilityHandler && typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', this._visibilityHandler);
            this._visibilityHandler = null;
        }

        this._removeControls();

        if (this._activeModule && typeof this._activeModule.destroy === 'function') {
            this._activeModule.destroy();
        }

        if (this._canvas && this._canvas.parentNode) {
            this._canvas.parentNode.removeChild(this._canvas);
        }

        this._canvas = null;
        this._ctx = null;
        this._activeModule = null;

        return this;
    }

    /**
     * Check if currently running.
     * @returns {boolean}
     */
    isRunning() {
        return this._running && !this._paused;
    }

    /**
     * Toggle on/off.
     * @returns {EventOverlayEngine}
     */
    toggle() {
        if (this._running) {
            this.stop();
        } else {
            this.start();
        }
        return this;
    }
}


// ─── christmas EVENT ───
/**
 * 🎄 Christmas at Dusk Event Module for Event Overlay
 * Features:
 *  - Multilayer Snowfall (3 depth layers + cached 6-sided snow crystals among foreground flakes)
 *  - Upper String Lights (curved quadratic Bézier cable with sag, sockets, cached bulb/glow sprites, gentle twinkle)
 *  - Procedural Christmas Tree (bottom-left default, responsive/hidden on tiny viewports, cached static geometry + dynamic lights)
 *  - Golden Sparkle & triggerBurst(x, y) (bounded pool: 12-28 per burst, max 100 active, short cooldown)
 *  - Strict option validation (never mutates caller options, preserves false/0, handles NaN/Infinity, clamps ranges, validates RGB colors)
 *  - Respects options.reducedMotion and frame-independent dt physics
 *  - Transparent overlay, zero runtime dependencies, no global click interception
 *
 * @module event-overlay/events/christmas
 */



const CHRISTMAS_COLORS = [
    { r: 255, g: 209, b: 102 }, // Warm Gold
    { r: 214, g: 40, b: 57 },   // Cranberry Red
    { r: 46, g: 139, b: 87 },   // Holly Pine Green
    { r: 168, g: 218, b: 255 }, // Frosted Ice Blue
    { r: 255, g: 173, b: 96 },  // Candlelight Amber
    { r: 255, g: 248, b: 231 }  // Champagne Warm White
];

const DEFAULT_OPTIONS = {
    enableSnow: true,
    snowCount: 90,
    snowSpeed: 1,
    wind: 0.25,
    enableLights: true,
    enableTree: true,
    enableBursts: true
};

const MAX_SNOW_DESKTOP = 240;
const MAX_SNOW_MOBILE = 60;
const MAX_SNOW_REDUCED = 24;
const MOBILE_BREAKPOINT = 768;
const TINY_VIEWPORT_WIDTH = 480;
const TINY_VIEWPORT_HEIGHT = 420;
const MAX_BURST_PARTICLES = 100;
const BURST_MIN_COUNT = 12;
const BURST_MAX_COUNT = 28;
const BURST_COOLDOWN_MS = 120;

function toFiniteNumber(value, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return fallback;
    }
    return value;
}

function toBoolean(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
}

function isValidRgbColor(c) {
    if (!c || typeof c !== 'object') return false;
    return (
        typeof c.r === 'number' && Number.isFinite(c.r) &&
        typeof c.g === 'number' && Number.isFinite(c.g) &&
        typeof c.b === 'number' && Number.isFinite(c.b)
    );
}

function normalizeColors(input) {
    if (!Array.isArray(input) || input.length === 0) {
        return CHRISTMAS_COLORS.map((c) => ({ r: c.r, g: c.g, b: c.b }));
    }
    const valid = [];
    for (let i = 0; i < input.length; i++) {
        const c = input[i];
        if (isValidRgbColor(c)) {
            valid.push({
                r: Math.round(clamp(c.r, 0, 255)),
                g: Math.round(clamp(c.g, 0, 255)),
                b: Math.round(clamp(c.b, 0, 255))
            });
        }
    }
    if (valid.length === 0) {
        return CHRISTMAS_COLORS.map((c) => ({ r: c.r, g: c.g, b: c.b }));
    }
    return valid;
}

function normalizeOptions(rawOptions, viewportWidth) {
    const src = rawOptions && typeof rawOptions === 'object' ? rawOptions : {};
    const reducedMotion = src.reducedMotion === true;
    const isMobile = toFiniteNumber(viewportWidth, 1280) < MOBILE_BREAKPOINT;

    const enableSnow = toBoolean(src.enableSnow, DEFAULT_OPTIONS.enableSnow);
    const rawSnowCount = Math.round(clamp(toFiniteNumber(src.snowCount, DEFAULT_OPTIONS.snowCount), 0, MAX_SNOW_DESKTOP));
    let snowCount = Math.min(rawSnowCount, isMobile ? MAX_SNOW_MOBILE : MAX_SNOW_DESKTOP);
    if (reducedMotion) {
        snowCount = Math.min(snowCount, MAX_SNOW_REDUCED);
    }

    const snowSpeed = clamp(toFiniteNumber(src.snowSpeed, DEFAULT_OPTIONS.snowSpeed), 0, 3);
    const wind = clamp(toFiniteNumber(src.wind, DEFAULT_OPTIONS.wind), -1, 1);
    const enableLights = toBoolean(src.enableLights, DEFAULT_OPTIONS.enableLights);
    const enableTree = toBoolean(src.enableTree, DEFAULT_OPTIONS.enableTree);
    const enableBursts = toBoolean(src.enableBursts, DEFAULT_OPTIONS.enableBursts);
    const colors = normalizeColors(src.colors);

    return {
        enableSnow,
        snowCount,
        snowSpeed,
        wind,
        enableLights,
        enableTree,
        enableBursts,
        colors,
        reducedMotion
    };
}

function createOffscreenCanvas(width, height) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return null;
    }
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext ? c.getContext('2d') : null;
    if (!ctx) return null;
    return { canvas: c, ctx };
}

function createSnowCrystalSprite(size = 24) {
    const surface = createOffscreenCanvas(size, size);
    if (!surface) return null;
    const { canvas, ctx } = surface;
    const half = size / 2;
    const radius = half * 0.78;

    ctx.save();
    ctx.translate(half, half);
    ctx.strokeStyle = 'rgba(240, 248, 255, 0.92)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.2;

    for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -radius);
        ctx.stroke();

        // Small branch ticks
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.55);
        ctx.lineTo(-radius * 0.25, -radius * 0.78);
        ctx.moveTo(0, -radius * 0.55);
        ctx.lineTo(radius * 0.25, -radius * 0.78);
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.restore();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return canvas;
}

function createGlowSprite(color, size = 48) {
    const surface = createOffscreenCanvas(size, size);
    if (!surface) return null;
    const { canvas, ctx } = surface;
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(255,252,240,0.95)`);
    grad.addColorStop(0.22, `rgba(${color.r},${color.g},${color.b},0.85)`);
    grad.addColorStop(0.55, `rgba(${color.r},${color.g},${color.b},0.25)`);
    grad.addColorStop(1, `rgba(${color.r},${color.g},${color.b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return canvas;
}

function drawFourPointStar(ctx, x, y, outerR, innerR, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = `rgba(${color.r},${color.g},${color.b},${clamp(alpha, 0, 1)})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawFivePointStar(ctx, x, y, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

const ChristmasEvent = {
    id: 'christmas',
    name: 'Christmas at Dusk',

    init(ctx, width, height, options = {}) {
        this._width = toFiniteNumber(width, 1280);
        this._height = toFiniteNumber(height, 720);
        this._rawOptions = options && typeof options === 'object' ? { ...options } : {};
        if (Array.isArray(options?.colors)) {
            this._rawOptions.colors = options.colors.map((c) => (c && typeof c === 'object' ? { ...c } : c));
        }
        this._options = normalizeOptions(this._rawOptions, this._width);

        this._snowflakes = [];
        this._lights = [];
        this._burstParticles = [];
        this._treeLights = [];
        this._sparkles = [];
        this._lastBurstTime = -Infinity;
        this._timeSec = 0;

        this._crystalSprite = createSnowCrystalSprite(24);
        this._glowSprites = this._options.colors.map((c) => createGlowSprite(c, 44));
        this._goldGlowSprite = createGlowSprite({ r: 255, g: 215, b: 102 }, 48);
        this._treeCache = null;
        this._treeBounds = null;

        this._buildSnowflakes();
        this._buildStringLights();
        this._buildTree();
    },

    _buildSnowflakes() {
        this._snowflakes = [];
        if (!this._options.enableSnow || this._options.snowCount <= 0) return;

        const w = Math.max(1, this._width);
        const h = Math.max(1, this._height);
        const count = this._options.snowCount;

        for (let i = 0; i < count; i++) {
            const ratio = i / count;
            // 3 depth layers: 0 = far (45%), 1 = mid (35%), 2 = foreground (20%)
            const layer = ratio < 0.45 ? 0 : ratio < 0.8 ? 1 : 2;
            const isCrystal = layer === 2 && i % 3 === 0;
            this._snowflakes.push({
                x: Math.random() * w,
                y: Math.random() * h,
                layer,
                isCrystal,
                radius: layer === 0 ? randomRange(1.0, 1.9) : layer === 1 ? randomRange(1.8, 3.1) : randomRange(3.2, 5.2),
                speedY: layer === 0 ? randomRange(18, 30) : layer === 1 ? randomRange(34, 54) : randomRange(56, 82),
                driftScale: layer === 0 ? 0.55 : layer === 1 ? 1.0 : 1.45,
                alpha: layer === 0 ? randomRange(0.28, 0.48) : layer === 1 ? randomRange(0.5, 0.72) : randomRange(0.75, 0.94),
                swayPhase: randomRange(0, Math.PI * 2),
                swayFreq: randomRange(0.8, 1.8),
                swayAmp: layer === 0 ? randomRange(6, 12) : layer === 1 ? randomRange(12, 22) : randomRange(16, 28),
                rotation: randomRange(0, Math.PI * 2),
                rotSpeed: randomRange(-0.8, 0.8)
            });
        }
    },

    _buildStringLights() {
        this._lights = [];
        if (!this._options.enableLights) return;

        const w = Math.max(1, this._width);
        const h = Math.max(1, this._height);
        const isMobile = w < MOBILE_BREAKPOINT;
        const count = isMobile ? Math.max(9, Math.min(14, Math.floor(w / 38))) : Math.max(16, Math.min(34, Math.floor(w / 52)));
        const sag = isMobile ? clamp(h * 0.065, 22, 46) : clamp(h * 0.09, 44, 92);
        const startX = -12;
        const endX = w + 12;
        const startY = isMobile ? 6 : 8;
        const endY = isMobile ? 8 : 12;
        const ctrlX = w * 0.5;
        const ctrlY = sag;

        this._cableCurve = { startX, startY, ctrlX, ctrlY, endX, endY };
        const colors = this._options.colors;

        for (let i = 0; i < count; i++) {
            const t = (i + 0.5) / count;
            const omt = 1 - t;
            const x = omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX;
            const y = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY;
            const colorIdx = i % colors.length;
            this._lights.push({
                x,
                y,
                colorIdx,
                color: colors[colorIdx],
                phase: randomRange(0, Math.PI * 2),
                freq: randomRange(0.7, 1.55),
                dropLen: isMobile ? 7 : 9,
                radius: isMobile ? 3.2 : 4.2
            });
        }
    },

    _buildTree() {
        this._treeCache = null;
        this._treeBounds = null;
        this._treeLights = [];
        this._sparkles = [];

        if (!this._options.enableTree) return;
        if (this._width < TINY_VIEWPORT_WIDTH || this._height < TINY_VIEWPORT_HEIGHT) {
            return;
        }

        const scale = clamp(Math.min(this._width / 1280, this._height / 760), 0.62, 1.18);
        const treeW = Math.round(170 * scale);
        const treeH = Math.round(235 * scale);
        const pad = Math.round(28 * scale);
        const canvasW = treeW + pad * 2;
        const canvasH = treeH + pad * 2;

        // Place bottom-left with safe breathing room from viewport edge
        const marginLeft = Math.round(clamp(this._width * 0.025, 16, 40));
        const marginBottom = Math.round(clamp(this._height * 0.02, 10, 24));
        const drawX = marginLeft - pad;
        const drawY = this._height - canvasH + pad - marginBottom;

        this._treeBounds = { x: drawX, y: drawY, w: canvasW, h: canvasH, scale, centerX: drawX + canvasW / 2, topY: drawY + pad + 18 * scale };

        const surface = createOffscreenCanvas(canvasW, canvasH);
        const cx = canvasW / 2;
        const baseY = canvasH - pad;
        const colors = this._options.colors;

        if (surface) {
            const { canvas, ctx } = surface;

            // Soft ground snow mound beneath the tree
            const groundGrad = ctx.createRadialGradient(cx, baseY - 2 * scale, 6 * scale, cx, baseY - 2 * scale, treeW * 0.48);
            groundGrad.addColorStop(0, 'rgba(220, 236, 255, 0.34)');
            groundGrad.addColorStop(0.65, 'rgba(180, 210, 240, 0.14)');
            groundGrad.addColorStop(1, 'rgba(180, 210, 240, 0)');
            ctx.fillStyle = groundGrad;
            ctx.beginPath();
            ctx.ellipse(cx, baseY - 2 * scale, treeW * 0.48, 12 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Trunk
            const trunkW = 20 * scale;
            const trunkH = 30 * scale;
            const trunkGrad = ctx.createLinearGradient(cx - trunkW / 2, 0, cx + trunkW / 2, 0);
            trunkGrad.addColorStop(0, '#3D2314');
            trunkGrad.addColorStop(0.45, '#5C3824');
            trunkGrad.addColorStop(1, '#2D190E');
            ctx.fillStyle = trunkGrad;
            ctx.fillRect(cx - trunkW / 2, baseY - trunkH, trunkW, trunkH);

            // Layered asymmetric pine branches (bottom to top)
            const tiers = [
                { y: baseY - 26 * scale, w: 146 * scale, h: 66 * scale, skew: -3 * scale },
                { y: baseY - 62 * scale, w: 124 * scale, h: 62 * scale, skew: 4 * scale },
                { y: baseY - 96 * scale, w: 100 * scale, h: 56 * scale, skew: -2 * scale },
                { y: baseY - 128 * scale, w: 76 * scale, h: 50 * scale, skew: 3 * scale },
                { y: baseY - 158 * scale, w: 52 * scale, h: 46 * scale, skew: -1.5 * scale }
            ];

            tiers.forEach((tier, idx) => {
                const topY = tier.y - tier.h;
                const leftX = cx - tier.w / 2 + tier.skew;
                const rightX = cx + tier.w / 2 + tier.skew * 0.4;
                const grad = ctx.createLinearGradient(cx, topY, cx, tier.y);
                grad.addColorStop(0, idx > 2 ? '#1F6346' : '#19543B');
                grad.addColorStop(1, '#0D2F22');

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(cx + tier.skew * 0.25, topY);
                ctx.quadraticCurveTo(leftX + tier.w * 0.2, tier.y - tier.h * 0.35, leftX, tier.y);
                // Scalloped bottom edge for pine boughs
                const notches = 4;
                for (let n = 0; n < notches; n++) {
                    const segStart = leftX + (n / notches) * (rightX - leftX);
                    const segEnd = leftX + ((n + 1) / notches) * (rightX - leftX);
                    const mid = (segStart + segEnd) / 2;
                    ctx.quadraticCurveTo(mid, tier.y + (n % 2 === 0 ? 7 : 4) * scale, segEnd, tier.y - 2 * scale);
                }
                ctx.quadraticCurveTo(rightX - tier.w * 0.2, tier.y - tier.h * 0.35, cx + tier.skew * 0.25, topY);
                ctx.closePath();
                ctx.fill();

                // Soft snow caps along the upper outer edges
                ctx.strokeStyle = 'rgba(232, 244, 255, 0.55)';
                ctx.lineWidth = Math.max(1.8, 3.2 * scale);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(leftX + 4 * scale, tier.y - 2 * scale);
                ctx.quadraticCurveTo(leftX + tier.w * 0.14, tier.y - tier.h * 0.14, leftX + tier.w * 0.24, tier.y - tier.h * 0.08);
                ctx.moveTo(rightX - 4 * scale, tier.y - 3 * scale);
                ctx.quadraticCurveTo(rightX - tier.w * 0.14, tier.y - tier.h * 0.15, rightX - tier.w * 0.22, tier.y - tier.h * 0.09);
                ctx.stroke();
            });

            // Static ornaments
            const ornaments = [
                { rx: -0.26, ry: -34, r: 4.4, ci: 1 },
                { rx: 0.18, ry: -42, r: 4.0, ci: 0 },
                { rx: 0.34, ry: -30, r: 3.6, ci: 3 },
                { rx: -0.04, ry: -54, r: 3.8, ci: 4 },
                { rx: -0.22, ry: -76, r: 4.1, ci: 3 },
                { rx: 0.2, ry: -82, r: 4.2, ci: 1 },
                { rx: 0.02, ry: -102, r: 3.6, ci: 0 },
                { rx: -0.16, ry: -112, r: 3.7, ci: 4 },
                { rx: 0.16, ry: -120, r: 3.5, ci: 3 },
                { rx: -0.08, ry: -140, r: 3.4, ci: 1 },
                { rx: 0.1, ry: -146, r: 3.2, ci: 0 }
            ];
            ornaments.forEach((o) => {
                const ox = cx + o.rx * treeW;
                const oy = baseY + o.ry * scale;
                const c = colors[o.ci % colors.length];
                ctx.fillStyle = `rgb(${c.r},${c.g},${c.b})`;
                ctx.beginPath();
                ctx.arc(ox, oy, o.r * scale, 0, Math.PI * 2);
                ctx.fill();
                // Glossy highlight
                ctx.fillStyle = 'rgba(255,255,255,0.65)';
                ctx.beginPath();
                ctx.arc(ox - o.r * 0.3 * scale, oy - o.r * 0.3 * scale, o.r * 0.28 * scale, 0, Math.PI * 2);
                ctx.fill();
            });

            // Golden star topper
            const starY = baseY - 206 * scale;
            const starGlow = ctx.createRadialGradient(cx, starY, 1, cx, starY, 22 * scale);
            starGlow.addColorStop(0, 'rgba(255, 238, 160, 0.88)');
            starGlow.addColorStop(0.45, 'rgba(255, 200, 75, 0.35)');
            starGlow.addColorStop(1, 'rgba(255, 200, 75, 0)');
            ctx.fillStyle = starGlow;
            ctx.beginPath();
            ctx.arc(cx, starY, 22 * scale, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFD166';
            drawFivePointStar(ctx, cx, starY, 11 * scale, 4.8 * scale);
            ctx.fill();

            this._treeCache = canvas;
        }

        // Dynamic twinkling fairy lights on the tree
        const lightOffsets = [
            [-0.3, -38], [-0.12, -32], [0.09, -36], [0.27, -40],
            [-0.24, -68], [-0.04, -66], [0.15, -70], [0.28, -64],
            [-0.18, -98], [0.0, -96], [0.18, -98],
            [-0.12, -128], [0.06, -126], [0.16, -132],
            [-0.06, -154], [0.07, -156],
            [0, -206] // star center shimmer
        ];
        lightOffsets.forEach(([rx, ry], idx) => {
            this._treeLights.push({
                x: drawX + cx + rx * treeW,
                y: drawY + baseY + ry * scale,
                colorIdx: idx % colors.length,
                color: colors[idx % colors.length],
                phase: randomRange(0, Math.PI * 2),
                freq: randomRange(0.9, 1.8),
                isStar: idx === lightOffsets.length - 1
            });
        });
    },

    resize(width, height) {
        this._width = toFiniteNumber(width, this._width);
        this._height = toFiniteNumber(height, this._height);
        this._options = normalizeOptions(this._rawOptions, this._width);
        this._buildSnowflakes();
        this._buildStringLights();
        this._buildTree();
    },

    triggerBurst(x, y) {
        if (!this._options || !this._options.enableBursts || this._options.reducedMotion) {
            return 0;
        }
        const bx = toFiniteNumber(x, NaN);
        const by = toFiniteNumber(y, NaN);
        if (!Number.isFinite(bx) || !Number.isFinite(by)) return 0;

        const nowMs = this._timeSec * 1000;
        if (nowMs - this._lastBurstTime < BURST_COOLDOWN_MS) {
            return 0;
        }
        this._lastBurstTime = nowMs;

        const available = MAX_BURST_PARTICLES - this._burstParticles.length;
        if (available <= 0) return 0;

        const desired = Math.floor(randomRange(BURST_MIN_COUNT, BURST_MAX_COUNT + 1));
        const count = Math.min(desired, available);

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + randomRange(-0.18, 0.18);
            const speed = randomRange(42, 145);
            const color = i % 3 === 0
                ? { r: 255, g: 245, b: 205 }
                : this._options.colors[i % this._options.colors.length];
            this._burstParticles.push({
                x: bx,
                y: by,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - randomRange(10, 35),
                size: randomRange(2.2, 5.2),
                life: 0,
                maxLife: randomRange(0.55, 1.05),
                color,
                isStar: i % 2 === 0
            });
        }

        return count;
    },

    update(time, delta, width, height) {
        const dt = clamp(toFiniteNumber(delta, 16.67), 0, 64) / 1000;
        this._timeSec += dt;

        const w = Math.max(1, toFiniteNumber(width, this._width));
        const h = Math.max(1, toFiniteNumber(height, this._height));
        const { snowSpeed, wind, reducedMotion } = this._options;

        // Multilayer Snowfall (snowSpeed === 0 freezes both falling and wind drift)
        if (this._options.enableSnow && snowSpeed > 0) {
            const windPxPerSec = wind * 58 * snowSpeed;
            for (let i = 0; i < this._snowflakes.length; i++) {
                const f = this._snowflakes[i];
                const sway = Math.sin(this._timeSec * f.swayFreq + f.swayPhase) * f.swayAmp * dt;
                f.y += f.speedY * snowSpeed * dt;
                f.x += windPxPerSec * f.driftScale * dt + sway;
                if (f.isCrystal) {
                    f.rotation += f.rotSpeed * snowSpeed * dt;
                }

                // Recycle particles cleanly at viewport boundaries
                if (f.y > h + 14) {
                    f.y = -12;
                    f.x = Math.random() * w;
                }
                if (f.x > w + 16) f.x = -14;
                else if (f.x < -16) f.x = w + 14;
            }
        }

        // Update burst particles (frame-independent)
        if (this._burstParticles.length > 0) {
            const drag = Math.pow(0.28, dt);
            for (let i = 0; i < this._burstParticles.length; i++) {
                const p = this._burstParticles[i];
                p.vx *= drag;
                p.vy = p.vy * drag + 115 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life += dt;
            }
            filterInPlace(this._burstParticles, (p) => p.life < p.maxLife);
        }

        // Subtle ambient sparkle near tree star (skipped under reducedMotion)
        if (this._options.enableTree && this._treeBounds && !reducedMotion) {
            if (this._sparkles.length < 6 && Math.random() < dt * 1.8) {
                this._sparkles.push({
                    x: this._treeBounds.centerX + randomRange(-26, 26) * this._treeBounds.scale,
                    y: this._treeBounds.topY + randomRange(-12, 16) * this._treeBounds.scale,
                    life: 0,
                    maxLife: randomRange(0.7, 1.3),
                    size: randomRange(2.5, 4.5)
                });
            }
            for (let i = 0; i < this._sparkles.length; i++) {
                this._sparkles[i].life += dt;
            }
            filterInPlace(this._sparkles, (s) => s.life < s.maxLife);
        }
    },

    draw(ctx, width, height, time) {
        if (!ctx) return;
        const t = this._timeSec || (toFiniteNumber(time, 0) / 1000);
        const { reducedMotion } = this._options;

        // 1. Far & Mid Snow Layers (behind tree)
        if (this._options.enableSnow && this._snowflakes.length > 0) {
            ctx.save();
            for (let i = 0; i < this._snowflakes.length; i++) {
                const f = this._snowflakes[i];
                if (f.layer === 2) continue;
                ctx.fillStyle = `rgba(240,248,255,${f.alpha})`;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2. Procedural Christmas Tree (cached static geometry + dynamic twinkling lights)
        if (this._options.enableTree && this._treeBounds) {
            if (this._treeCache) {
                ctx.drawImage(this._treeCache, this._treeBounds.x, this._treeBounds.y);
            }

            // Dynamic fairy lights on tree
            for (let i = 0; i < this._treeLights.length; i++) {
                const l = this._treeLights[i];
                const twinkle = reducedMotion ? 0.8 : 0.58 + 0.42 * (0.5 + 0.5 * Math.sin(t * l.freq + l.phase));
                const sprite = l.isStar ? this._goldGlowSprite : this._glowSprites[l.colorIdx];
                if (sprite) {
                    const size = (l.isStar ? 34 : 18) * this._treeBounds.scale;
                    ctx.save();
                    ctx.globalAlpha = twinkle * (l.isStar ? 0.85 : 0.9);
                    ctx.drawImage(sprite, l.x - size / 2, l.y - size / 2, size, size);
                    ctx.restore();
                } else {
                    ctx.fillStyle = `rgba(${l.color.r},${l.color.g},${l.color.b},${twinkle})`;
                    ctx.beginPath();
                    ctx.arc(l.x, l.y, l.isStar ? 4 : 2.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Ambient golden sparkles near star
            for (let i = 0; i < this._sparkles.length; i++) {
                const s = this._sparkles[i];
                const progress = s.life / s.maxLife;
                const alpha = Math.sin(progress * Math.PI) * 0.9;
                drawFourPointStar(ctx, s.x, s.y, s.size, s.size * 0.28, { r: 255, g: 228, b: 148 }, alpha);
            }
        }

        // 3. Upper String Lights (quadratic Bézier cable, sockets, cached glow sprites)
        if (this._options.enableLights && this._cableCurve && this._lights.length > 0) {
            const c = this._cableCurve;
            ctx.save();
            ctx.strokeStyle = 'rgba(20, 26, 36, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(c.startX, c.startY);
            ctx.quadraticCurveTo(c.ctrlX, c.ctrlY, c.endX, c.endY);
            ctx.stroke();

            for (let i = 0; i < this._lights.length; i++) {
                const l = this._lights[i];
                const twinkle = reducedMotion ? 0.85 : 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(t * l.freq + l.phase));

                // Socket
                ctx.fillStyle = '#1E293B';
                ctx.fillRect(l.x - 2.2, l.y - 1, 4.4, l.dropLen * 0.65);

                const by = l.y + l.dropLen;
                const sprite = this._glowSprites[l.colorIdx];
                if (sprite) {
                    const glowSize = l.radius * 7.2;
                    ctx.save();
                    ctx.globalAlpha = twinkle;
                    ctx.drawImage(sprite, l.x - glowSize / 2, by - glowSize / 2, glowSize, glowSize);
                    ctx.restore();
                }

                // Bulb glass
                ctx.fillStyle = `rgba(${l.color.r},${l.color.g},${l.color.b},${clamp(twinkle + 0.15, 0, 1)})`;
                ctx.beginPath();
                ctx.arc(l.x, by, l.radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = `rgba(255,255,255,${twinkle * 0.6})`;
                ctx.beginPath();
                ctx.arc(l.x - l.radius * 0.25, by - l.radius * 0.25, l.radius * 0.32, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 4. Foreground Snow Layer (with cached 6-sided snow crystals)
        if (this._options.enableSnow && this._snowflakes.length > 0) {
            ctx.save();
            for (let i = 0; i < this._snowflakes.length; i++) {
                const f = this._snowflakes[i];
                if (f.layer !== 2) continue;

                if (f.isCrystal && this._crystalSprite) {
                    const size = f.radius * 4.2;
                    ctx.save();
                    ctx.translate(f.x, f.y);
                    ctx.rotate(f.rotation);
                    ctx.globalAlpha = f.alpha;
                    ctx.drawImage(this._crystalSprite, -size / 2, -size / 2, size, size);
                    ctx.restore();
                } else {
                    ctx.fillStyle = `rgba(248,252,255,${f.alpha})`;
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }

        // 5. Golden Sparkle Bursts
        if (this._burstParticles.length > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < this._burstParticles.length; i++) {
                const p = this._burstParticles[i];
                const fade = clamp(1 - p.life / p.maxLife, 0, 1);
                if (p.isStar) {
                    drawFourPointStar(ctx, p.x, p.y, p.size * fade * 1.4, p.size * fade * 0.35, p.color, fade);
                } else {
                    ctx.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${fade})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, Math.max(0.6, p.size * fade * 0.65), 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }
    },

    destroy() {
        this._snowflakes = [];
        this._lights = [];
        this._burstParticles = [];
        this._treeLights = [];
        this._sparkles = [];
        this._crystalSprite = null;
        this._glowSprites = [];
        this._goldGlowSprite = null;
        this._treeCache = null;
        this._treeBounds = null;
        this._cableCurve = null;
    }
};




registerEvent(ChristmasEvent);

let _activeInstance = null;

function start(options = {}) {
    if (_activeInstance) {
        _activeInstance.stop();
    }
    const opts = Object.assign({}, options, { event: 'christmas', eventOptions: options });
    _activeInstance = new EventOverlayEngine(opts);
    _activeInstance.start();
    return _activeInstance;
}

function stop() {
    if (_activeInstance) {
        _activeInstance.stop();
        _activeInstance = null;
    }
}
function pause() {
    if (_activeInstance) {
        _activeInstance.pause();
    }
}

function resume() {
    if (_activeInstance) {
        _activeInstance.resume();
    }
}

function togglePause() {
    if (_activeInstance) {
        _activeInstance.togglePause();
    }
}

function isPaused() {
    return _activeInstance ? _activeInstance.isPaused() : false;
}

function dismiss() {
    if (_activeInstance) {
        _activeInstance.dismiss();
    }
}

function undismiss() {
    if (_activeInstance) {
        _activeInstance.undismiss();
    }
}

function toggle(options = {}) {
    if (_activeInstance && _activeInstance.isRunning()) {
        stop();
    } else {
        start(options);
    }
}

function isRunning() {
    return _activeInstance ? _activeInstance.isRunning() : false;
}


const ChristmasOverlay = {
    version: '1.1.0',
    start,
    stop,
    pause,
    resume,
    togglePause,
    isPaused,
    dismiss,
    undismiss,
    toggle,
    isRunning,
    ChristmasEvent,
    CHRISTMAS_COLORS,
    EventOverlayEngine
};

    if (typeof document !== 'undefined') {
        var _script = document.currentScript || (function () {
            var s = document.getElementsByTagName('script');
            return s[s.length - 1];
        })();
        if (_script && _script.hasAttribute('data-autostart')) {
            var _init = function () {
                var opts = {};
                if (_script.getAttribute('data-z-index')) opts.zIndex = parseInt(_script.getAttribute('data-z-index'), 10);
                if (_script.getAttribute('data-opacity')) opts.opacity = parseFloat(_script.getAttribute('data-opacity'));
                if (_script.getAttribute('data-duration')) opts.duration = parseInt(_script.getAttribute('data-duration'), 10);
                if (_script.getAttribute('data-snow-count')) opts.snowCount = parseInt(_script.getAttribute('data-snow-count'), 10);
                if (_script.getAttribute('data-snow-speed')) opts.snowSpeed = parseFloat(_script.getAttribute('data-snow-speed'));
                if (_script.getAttribute('data-wind')) opts.wind = parseFloat(_script.getAttribute('data-wind'));
                ChristmasOverlay.start(opts);
            };
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', _init);
            } else {
                _init();
            }
        }
    }

    return ChristmasOverlay;
}));
