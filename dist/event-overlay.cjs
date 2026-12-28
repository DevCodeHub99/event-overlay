/**
 * 🎆 @event-overlay/core v1.1.0 — Unified UMD Build
 * @license MIT
 */
(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.EventOverlay = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

/**
 * 🎆 @event-overlay/core v1.1.0 — Unified Bundle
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


// ─── HOLI EVENT ───
/**
 * 🎨 Holi Festival Event Module for Event Overlay
 * Features:
 *  - Colorful water balloons launched from all 4 screen edges
 *  - Pichkaari (water gun) streams sweeping across screen
 *  - Realistic particle splash physics (water droplets + powder clouds)
 *  - Ambient pulsating color corners
 *
 * @module event-overlay/events/holi
 */



const HOLI_COLORS = [
    { r: 255, g: 105, b: 180 }, // Pink
    { r: 255, g: 223, b: 0 },   // Yellow
    { r: 50, g: 205, b: 50 },   // Green
    { r: 0, g: 191, b: 255 },   // Blue
    { r: 255, g: 140, b: 0 },   // Orange
    { r: 148, g: 0, b: 211 },   // Violet
    { r: 0, g: 255, b: 255 },   // Cyan
    { r: 255, g: 20, b: 147 },  // DeepPink
    { r: 173, g: 255, b: 47 }   // GreenYellow
];

const MAX_PICHKAARI_PARTICLES = 600;
const MAX_SPLASHES = 35;

class Particle {
    constructor(x, y, color, isPowder, vx, vy, gravity = 0.4) {
        this.x = x;
        this.y = y;
        this.isPowder = isPowder;
        this.gravity = gravity;
        this.color = color || HOLI_COLORS[0];
        this.life = 0;

        if (isPowder) {
            this.vx = vx ?? (Math.random() - 0.5) * 16;
            this.vy = vy ?? (Math.random() - 0.5) * 16;
            this.maxLife = randomRange(30, 75);
            this.size = Math.max(1, randomRange(4, 14));
        } else {
            this.vx = vx ?? (Math.random() - 0.5) * 12;
            this.vy = vy ?? (Math.random() - 0.5) * 12;
            this.maxLife = randomRange(20, 40);
            this.size = Math.max(1, randomRange(2, 7));
        }
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;

        if (this.isPowder) {
            this.vx *= 0.88;
            this.vy *= 0.88;
            this.size = Math.max(0.5, this.size * 0.98);
        } else {
            this.vy += this.gravity;
        }

        this.life++;
    }

    draw(ctx) {
        const fadeOut = Math.max(0, 1 - this.life / this.maxLife);
        const alpha = Math.max(0, fadeOut * (this.isPowder ? 0.35 : 0.9));
        ctx.fillStyle = `rgba(${this.color.r},${this.color.g},${this.color.b},${alpha})`;

        const s = Math.max(0.5, this.size);
        if (!this.isPowder) {
            const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            const stretch = Math.max(1, speed / 4);
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(Math.atan2(this.vy, this.vx));
            ctx.beginPath();
            ctx.ellipse(0, 0, Math.max(0.5, s * stretch), s, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, s, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

class Splash {
    constructor(x, y, color, size) {
        this.x = x;
        this.y = y;
        this.color = color || HOLI_COLORS[0];
        this.life = 0;
        this.maxLife = 160;
        this.size = Math.max(10, size * 2.8);
        this.particles = [];

        for (let i = 0; i < 15; i++) {
            this.particles.push(new Particle(x, y, this.color, false));
        }
        for (let i = 0; i < 35; i++) {
            this.particles.push(new Particle(x, y, this.color, true));
        }
    }

    update() {
        this.life++;
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].update();
        }
        filterInPlace(this.particles, (p) => p.life < p.maxLife);
    }

    draw(ctx) {
        let alpha = 0.35;
        if (this.life > this.maxLife * 0.6) {
            alpha = Math.max(0, 1 - ((this.life - this.maxLife * 0.6) / (this.maxLife * 0.4))) * 0.35;
        }

        const radius = Math.max(1, this.size);
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.size);

        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        grad.addColorStop(0, `rgba(${this.color.r},${this.color.g},${this.color.b},${alpha})`);
        grad.addColorStop(0.5, `rgba(${this.color.r},${this.color.g},${this.color.b},${alpha * 0.5})`);
        grad.addColorStop(1, `rgba(${this.color.r},${this.color.g},${this.color.b},0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, radius * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].draw(ctx);
        }
    }
}

class Balloon {
    constructor(canvasWidth, canvasHeight, colors) {
        const colorList = colors && colors.length ? colors : HOLI_COLORS;
        this.active = true;
        this.radius = randomRange(14, 30);
        this.color = colorList[Math.floor(Math.random() * colorList.length)];
        this.burstLife = randomRange(20, 50);
        this.life = 0;
        this.gravity = 0.15;

        const w = Math.max(400, canvasWidth || window.innerWidth || 800);
        const h = Math.max(400, canvasHeight || window.innerHeight || 600);

        const side = Math.floor(Math.random() * 4);
        if (side === 0) {
            this.x = Math.random() * w;
            this.y = -50;
            this.vx = (Math.random() - 0.5) * 6;
            this.vy = randomRange(6, 12);
        } else if (side === 1) {
            this.x = -50;
            this.y = Math.random() * (h * 0.8);
            this.vx = randomRange(8, 16);
            this.vy = (Math.random() - 0.5) * 8;
        } else if (side === 2) {
            this.x = w + 50;
            this.y = Math.random() * (h * 0.8);
            this.vx = -randomRange(8, 16);
            this.vy = (Math.random() - 0.5) * 8;
        } else {
            this.x = Math.random() * w;
            this.y = h + 50;
            this.vx = (Math.random() - 0.5) * 8;
            this.vy = -randomRange(10, 18);
        }
    }

    update(canvasWidth, canvasHeight) {
        const w = canvasWidth || window.innerWidth;
        const h = canvasHeight || window.innerHeight;

        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.life++;

        const isInsideScreen = this.x > 0 && this.x < w && this.y > 0 && this.y < h;

        if ((this.life >= this.burstLife && isInsideScreen) ||
            this.y + this.radius >= h ||
            (this.vx > 0 && this.x + this.radius >= w) ||
            (this.vx < 0 && this.x - this.radius <= 0)) {

            this.active = false;
            const splashX = Math.min(w - 15, Math.max(15, this.x));
            const splashY = Math.min(h - 15, Math.max(15, this.y));
            return new Splash(splashX, splashY, this.color, this.radius);
        }

        if (this.y > h + 200 || this.x < -200 || this.x > w + 200) {
            this.active = false;
        }
        return null;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        const angle = Math.atan2(this.vy, this.vx);
        ctx.rotate(angle);

        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const stretch = Math.max(1, speed / 8);
        const r = Math.max(5, this.radius);
        const gradR = Math.max(1, r * stretch);

        const grad = ctx.createRadialGradient(r * 0.2, -r * 0.2, 0, 0, 0, gradR);
        grad.addColorStop(0, `rgba(${this.color.r},${this.color.g},${this.color.b},0.95)`);
        grad.addColorStop(1, `rgba(${this.color.r},${this.color.g},${this.color.b},0.75)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * stretch, r * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${this.color.r},${this.color.g},${this.color.b},1)`;
        ctx.beginPath();
        ctx.moveTo(-r * stretch - 2, 0);
        ctx.lineTo(-r * stretch - 8, -4);
        ctx.lineTo(-r * stretch - 8, 4);
        ctx.fill();

        ctx.restore();
    }
}

class Pichkaari {
    constructor(canvasWidth, canvasHeight, colors) {
        const colorList = colors && colors.length ? colors : HOLI_COLORS;
        this.color = colorList[Math.floor(Math.random() * colorList.length)];
        this.life = 0;
        this.maxLife = randomRange(50, 110);
        this.particles = [];
        this.active = true;

        const w = Math.max(400, canvasWidth || window.innerWidth || 800);
        const h = Math.max(400, canvasHeight || window.innerHeight || 600);

        const side = Math.floor(Math.random() * 3);
        if (side === 0) {
            this.x = -10;
            this.y = randomRange(h * 0.3, h * 0.7);
            this.vx = randomRange(20, 45);
            this.vy = -randomRange(5, 12);
        } else if (side === 1) {
            this.x = w + 10;
            this.y = randomRange(h * 0.3, h * 0.7);
            this.vx = -randomRange(20, 45);
            this.vy = -randomRange(5, 12);
        } else {
            this.x = randomRange(w * 0.2, w * 0.8);
            this.y = h + 10;
            this.vx = (Math.random() - 0.5) * 18;
            this.vy = -randomRange(25, 45);
        }
    }

    update() {
        this.life++;
        if (this.life < this.maxLife && this.particles.length < MAX_PICHKAARI_PARTICLES) {
            for (let i = 0; i < 12; i++) {
                if (this.particles.length >= MAX_PICHKAARI_PARTICLES) break;
                const pVx = this.vx + (Math.random() - 0.5) * 5;
                const pVy = this.vy + (Math.random() - 0.5) * 5;
                const particle = new Particle(this.x, this.y, this.color, false, pVx, pVy, 0.4);
                particle.maxLife = randomRange(50, 100);
                particle.size = randomRange(4, 9);
                this.particles.push(particle);
            }

            if (this.vx > 0) { this.vy -= 0.5; this.vx *= 0.98; }
            else if (this.vx < 0) { this.vy -= 0.5; this.vx *= 0.98; }
            else { this.vx += (Math.random() - 0.5) * 3; }
        }

        if (this.life >= this.maxLife && this.particles.length === 0) {
            this.active = false;
        }
        for (let j = 0; j < this.particles.length; j++) {
            this.particles[j].update();
        }
        filterInPlace(this.particles, (p) => p.life < p.maxLife);
    }

    draw(ctx) {
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].draw(ctx);
        }
    }
}

class AmbientCorner {
    constructor(x, y, canvasWidth, canvasHeight, colors) {
        this.x = x;
        this.y = y;
        this.baseRadius = Math.max(100, Math.max(canvasWidth || 800, canvasHeight || 600) * 0.35);
        this.timeOffset = Math.random() * 10000;

        const colorList = colors && colors.length ? colors : HOLI_COLORS;
        const pool = colorList.slice().sort(() => 0.5 - Math.random());
        this.color1 = pool[0];
        this.color2 = pool[1] || pool[0];
        this.color3 = pool[2] || pool[0];
    }

    draw(ctx, elapsed) {
        const time = elapsed + this.timeOffset;

        const pulse1 = Math.sin(time * 0.001) * 0.15 + 0.85;
        const pulse2 = Math.cos(time * 0.0013) * 0.15 + 0.85;

        const r1 = Math.max(10, this.baseRadius * pulse1);
        const r2 = Math.max(10, this.baseRadius * pulse2 * 0.6);

        ctx.save();

        const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r1);
        grad.addColorStop(0, `rgba(${this.color1.r},${this.color1.g},${this.color1.b},0.4)`);
        grad.addColorStop(0.5, `rgba(${this.color2.r},${this.color2.g},${this.color2.b},0.15)`);
        grad.addColorStop(1, `rgba(${this.color1.r},${this.color1.g},${this.color1.b},0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r1, 0, Math.PI * 2);
        ctx.fill();

        const grad2 = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r2);
        grad2.addColorStop(0, `rgba(${this.color3.r},${this.color3.g},${this.color3.b},0.45)`);
        grad2.addColorStop(1, `rgba(${this.color3.r},${this.color3.g},${this.color3.b},0)`);

        ctx.fillStyle = grad2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// ─────────────────────────────────────────────
// Holi Event Module
// ─────────────────────────────────────────────
const HoliEvent = {
    id: 'holi',
    name: 'Holi Festival Overlay',

    init(ctx, width, height, options = {}) {
        options = options && typeof options === 'object' ? options : {};
        const w = (Number.isFinite(width) && width > 0) ? width : (typeof window !== 'undefined' ? window.innerWidth : 800);
        const h = (Number.isFinite(height) && height > 0) ? height : (typeof window !== 'undefined' ? window.innerHeight : 600);
        const isMobile = w < 768;

        this.reducedMotion = Boolean(options.reducedMotion);
        this.colors = normalizeRgbColors(options.colors, HOLI_COLORS);
        this.maxBalloons = safeInt(options.maxBalloons, 0, 30, isMobile ? 7 : 15);
        this.maxPichkaaris = safeInt(options.maxPichkaaris, 0, 10, isMobile ? 2 : 4);
        if (this.reducedMotion) {
            this.maxBalloons = Math.min(this.maxBalloons, 3);
            this.maxPichkaaris = 0;
        }
        this.showAmbient = options.showAmbient ?? true;
        this._lastBurstTime = -Infinity;

        this.balloons = [];
        this.splashes = [];
        this.pichkaaris = [];

        this.ambientCorners = [
            new AmbientCorner(0, 0, w, h, this.colors),
            new AmbientCorner(w, 0, w, h, this.colors),
            new AmbientCorner(0, h, w, h, this.colors),
            new AmbientCorner(w, h, w, h, this.colors)
        ];

        this.lastDropTime = 0;
        this.nextDropDelay = randomRange(100, 300);
        this.lastPichkaariTime = 0;
        this.nextPichkaariDelay = randomRange(800, 2000);
    },

    resize(width, height) {
        const w = (Number.isFinite(width) && width > 0) ? width : (typeof window !== 'undefined' ? window.innerWidth : 800);
        const h = (Number.isFinite(height) && height > 0) ? height : (typeof window !== 'undefined' ? window.innerHeight : 600);
        const colors = this.colors || HOLI_COLORS;
        this.ambientCorners = [
            new AmbientCorner(0, 0, w, h, colors),
            new AmbientCorner(w, 0, w, h, colors),
            new AmbientCorner(0, h, w, h, colors),
            new AmbientCorner(w, h, w, h, colors)
        ];
    },

    triggerBurst(x, y) {
        if (this.reducedMotion) return 0;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - (this._lastBurstTime || 0) < 120) return 0;
        this._lastBurstTime = now;
        if (!Array.isArray(this.splashes)) this.splashes = [];
        while (this.splashes.length >= MAX_SPLASHES) {
            this.splashes.shift();
        }
        const colors = this.colors || HOLI_COLORS;
        const color = colors[Math.floor(Math.random() * colors.length)];
        this.splashes.push(new Splash(x, y, color, randomRange(18, 32)));
        return 1;
    },

    update(time, delta, width, height) {
        if (!Number.isFinite(time) || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        // Spawn balloons
        if (time - this.lastDropTime > this.nextDropDelay) {
            if (this.balloons.length < this.maxBalloons) {
                this.balloons.push(new Balloon(width, height, this.colors));
                if (Math.random() > 0.5) {
                    this.balloons.push(new Balloon(width, height, this.colors));
                }
            }
            this.lastDropTime = time;
            this.nextDropDelay = randomRange(80, 350);
        }

        // Spawn pichkaaris
        if (time - this.lastPichkaariTime > this.nextPichkaariDelay) {
            if (this.pichkaaris.length < this.maxPichkaaris) {
                this.pichkaaris.push(new Pichkaari(width, height, this.colors));
                if (Math.random() > 0.6) {
                    this.pichkaaris.push(new Pichkaari(width, height, this.colors));
                }
            }
            this.lastPichkaariTime = time;
            this.nextPichkaariDelay = randomRange(800, 2000);
        }

        // Splashes
        while (this.splashes.length > MAX_SPLASHES) {
            this.splashes.shift();
        }
        for (let i = 0; i < this.splashes.length; i++) {
            this.splashes[i].update();
        }
        filterInPlace(this.splashes, (s) => s.life < s.maxLife);

        // Balloons
        const remainingBalloons = [];
        for (let i = 0; i < this.balloons.length; i++) {
            const balloon = this.balloons[i];
            const splash = balloon.update(width, height);
            if (splash) this.splashes.push(splash);
            if (balloon.active) {
                remainingBalloons.push(balloon);
            }
        }
        this.balloons = remainingBalloons;

        // Pichkaaris
        const remainingPichkaaris = [];
        for (let i = 0; i < this.pichkaaris.length; i++) {
            const p = this.pichkaaris[i];
            p.update();
            if (p.active) remainingPichkaaris.push(p);
        }
        this.pichkaaris = remainingPichkaaris;
    },

    draw(ctx, width, height, time) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        time = Number.isFinite(time) ? time : 0;
        // Ambient Corners
        if (this.showAmbient) {
            for (let c = 0; c < this.ambientCorners.length; c++) {
                this.ambientCorners[c].draw(ctx, time);
            }
        }

        // Splashes
        for (let i = 0; i < this.splashes.length; i++) {
            this.splashes[i].draw(ctx);
        }

        // Balloons
        for (let i = 0; i < this.balloons.length; i++) {
            this.balloons[i].draw(ctx);
        }

        // Pichkaaris
        for (let i = 0; i < this.pichkaaris.length; i++) {
            this.pichkaaris[i].draw(ctx);
        }
    },

    destroy() {
        this.balloons = [];
        this.splashes = [];
        this.pichkaaris = [];
        this.ambientCorners = [];
    }
};




// ─── INDEPENDENCE DAY EVENT ───
/**
 * 🇮🇳 Independence Day Event Module for Event Overlay
 * Features:
 *  - 🌊 Flowing Indian National Tricolor Silk Wave with customizable opacity
 *  - Fluttering Indian National Flags (Tiranga) with cached 24-spoke Ashoka Chakra sprite & cloth wave physics
 *  - Flying Tri-color Kites with fluttering tails and trailing strings
 *  - Airshow Fighter Jets emitting Saffron, White, & Green smoke trails
 *  - Festive Tricolor & Gold Fireworks & Sparklers
 *  - Fluttering Marigold Petals & Tricolor Confetti
 *  - Ambient Tricolor Top/Bottom Glow
 *
 * @module event-overlay/events/independence-day
 */



const TRICOLOR = {
    saffron: { r: 255, g: 153, b: 51, hex: '#FF9933' },
    white: { r: 255, g: 255, b: 255, hex: '#FFFFFF' },
    green: { r: 19, g: 136, b: 8, hex: '#138808' },
    navy: { r: 0, g: 0, b: 128, hex: '#000080' },
    gold: { r: 255, g: 215, b: 0, hex: '#FFD700' }
};

const COLOR_LIST = [TRICOLOR.saffron, TRICOLOR.white, TRICOLOR.green, TRICOLOR.gold];

// ─────────────────────────────────────────────
// Ashoka Chakra Offscreen Sprite Cache
// ─────────────────────────────────────────────
let _chakraSpriteCanvas = null;

function getAshokaChakraSprite() {
    if (_chakraSpriteCanvas) return _chakraSpriteCanvas;
    if (typeof document === 'undefined') return null;

    const size = 128; // High-res cache
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const center = size / 2;
    const radius = size * 0.44;

    ctx.save();
    ctx.translate(center, center);

    // Outer Ring
    ctx.strokeStyle = TRICOLOR.navy.hex;
    ctx.lineWidth = size * 0.055;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Center Hub
    ctx.fillStyle = TRICOLOR.navy.hex;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // 24 Spokes
    ctx.lineWidth = size * 0.025;
    for (let i = 0; i < 24; i++) {
        const angle = (i * Math.PI * 2) / 24;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        ctx.stroke();
    }

    ctx.restore();
    _chakraSpriteCanvas = canvas;
    return _chakraSpriteCanvas;
}

// ─────────────────────────────────────────────
// 1. Flowing Indian National Tricolor Silk Wave
// ─────────────────────────────────────────────
class TricolorSilkWave {
    draw(ctx, w, h, time, opacity = 0.65) {
        if (opacity <= 0.01) return;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, opacity));

        const t = time * 0.0016;
        const waveY = h * 0.06;
        const waveHeight = Math.min(170, Math.max(85, h * 0.2));
        const stripeHeight = waveHeight / 3;
        const segments = 45;
        const dx = (w + 140) / segments;

        const ribbons = [
            {
                colorTop: 'rgba(255, 153, 51, 0.85)',
                colorBottom: 'rgba(255, 120, 0, 0.35)',
                glow: 'rgba(255, 200, 100, 0.45)',
                offsetY: 0
            },
            {
                colorTop: 'rgba(255, 255, 255, 0.9)',
                colorBottom: 'rgba(225, 235, 255, 0.4)',
                glow: 'rgba(255, 255, 255, 0.5)',
                offsetY: stripeHeight * 0.88
            },
            {
                colorTop: 'rgba(19, 136, 8, 0.85)',
                colorBottom: 'rgba(10, 95, 5, 0.35)',
                glow: 'rgba(45, 190, 30, 0.45)',
                offsetY: stripeHeight * 1.76
            }
        ];

        ribbons.forEach((ribbon, rIdx) => {
            const pointsTop = [];
            const pointsBottom = [];

            for (let i = 0; i <= segments; i++) {
                const x = i * dx - 70;
                const wave1 = Math.sin((x * 0.0032) - t * 1.3 + rIdx * 0.35) * 26;
                const wave2 = Math.cos((x * 0.0065) + t * 0.9) * 13;
                const wave3 = Math.sin((x * 0.0016) - t * 0.5) * 16;

                const yCenter = waveY + ribbon.offsetY + wave1 + wave2 + wave3 + (x / w) * (h * 0.04);
                const ribbonThickness = stripeHeight * (1 + Math.sin(x * 0.004 + t) * 0.22);

                pointsTop.push({ x, y: yCenter - ribbonThickness * 0.5 });
                pointsBottom.push({ x, y: yCenter + ribbonThickness * 0.5 });
            }

            const grad = ctx.createLinearGradient(0, waveY, 0, waveY + waveHeight * 1.4);
            grad.addColorStop(0, ribbon.colorTop);
            grad.addColorStop(1, ribbon.colorBottom);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(pointsTop[0].x, pointsTop[0].y);

            for (let i = 0; i < pointsTop.length - 1; i++) {
                const xc = (pointsTop[i].x + pointsTop[i + 1].x) / 2;
                const yc = (pointsTop[i].y + pointsTop[i + 1].y) / 2;
                ctx.quadraticCurveTo(pointsTop[i].x, pointsTop[i].y, xc, yc);
            }
            const lastTop = pointsTop[pointsTop.length - 1];
            ctx.lineTo(lastTop.x, lastTop.y);

            const lastBottom = pointsBottom[pointsBottom.length - 1];
            ctx.lineTo(lastBottom.x, lastBottom.y);

            for (let i = pointsBottom.length - 1; i > 0; i--) {
                const xc = (pointsBottom[i].x + pointsBottom[i - 1].x) / 2;
                const yc = (pointsBottom[i].y + pointsBottom[i - 1].y) / 2;
                ctx.quadraticCurveTo(pointsBottom[i].x, pointsBottom[i].y, xc, yc);
            }
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = ribbon.glow;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(pointsTop[0].x, pointsTop[0].y);
            for (let i = 0; i < pointsTop.length - 1; i++) {
                const xc = (pointsTop[i].x + pointsTop[i + 1].x) / 2;
                const yc = (pointsTop[i].y + pointsTop[i + 1].y) / 2;
                ctx.quadraticCurveTo(pointsTop[i].x, pointsTop[i].y, xc, yc);
            }
            ctx.stroke();
        });

        ctx.restore();
    }
}

// ─────────────────────────────────────────────
// 2. Indian National Flag (Tiranga with Cached Ashoka Chakra)
// ─────────────────────────────────────────────
class WavingFlag {
    constructor(canvasWidth, canvasHeight) {
        this.reset(canvasWidth, canvasHeight);
    }

    reset(w, h) {
        this.x = randomRange(w * 0.05, w * 0.9);
        this.y = h + randomRange(50, 250);
        this.width = randomRange(55, 90);
        this.height = this.width * (2 / 3);
        this.vx = randomRange(-0.6, 0.6);
        this.vy = -randomRange(1.1, 2.2);
        this.wobbleSpeed = randomRange(0.02, 0.04);
        this.timeOffset = randomRange(0, 1000);
        this.waveFreq = 0.08;
        this.waveAmp = randomRange(3, 6);
        this.active = true;
    }

    update(time, w, h) {
        this.y += this.vy;
        this.x += Math.sin((time + this.timeOffset) * this.wobbleSpeed) * 0.7 + this.vx;

        if (this.y < -this.height - 100) {
            this.active = false;
        }
    }

    draw(ctx, time) {
        ctx.save();
        ctx.translate(this.x, this.y);

        const w = this.width;
        const h = this.height;
        const stripeH = h / 3;
        const waveTime = (time + this.timeOffset) * 0.005;

        // Flagpole (Left Mast)
        const poleHeight = h * 1.6;
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(-4, -6, 4, poleHeight);

        // Golden Finial
        ctx.fillStyle = TRICOLOR.gold.hex;
        ctx.beginPath();
        ctx.arc(-2, -6, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // 3 Tricolor Bands with Wave Slices
        const slices = 16;
        const sliceWidth = w / slices;
        const stripes = [
            { color: TRICOLOR.saffron.hex, yOffset: 0 },
            { color: TRICOLOR.white.hex, yOffset: stripeH },
            { color: TRICOLOR.green.hex, yOffset: stripeH * 2 }
        ];

        stripes.forEach(stripe => {
            ctx.fillStyle = stripe.color;
            ctx.beginPath();
            for (let i = 0; i <= slices; i++) {
                const curX = i * sliceWidth;
                const wave = Math.sin(curX * this.waveFreq - waveTime) * this.waveAmp * (i / slices);
                const curY = stripe.yOffset + wave;

                if (i === 0) ctx.moveTo(curX, curY);
                else ctx.lineTo(curX, curY);
            }

            for (let i = slices; i >= 0; i--) {
                const curX = i * sliceWidth;
                const wave = Math.sin(curX * this.waveFreq - waveTime) * this.waveAmp * (i / slices);
                const curY = stripe.yOffset + stripeH + wave;
                ctx.lineTo(curX, curY);
            }
            ctx.closePath();
            ctx.fill();
        });

        // Blit Cached Ashoka Chakra Sprite
        const chakraSprite = getAshokaChakraSprite();
        const chakraDiameter = stripeH * 0.85;
        const chakraCenterX = w * 0.5;
        const chakraWave = Math.sin(chakraCenterX * this.waveFreq - waveTime) * this.waveAmp * 0.5;
        const chakraY = stripeH * 1.5 - chakraDiameter / 2 + chakraWave;

        if (chakraSprite) {
            ctx.drawImage(
                chakraSprite,
                chakraCenterX - chakraDiameter / 2,
                chakraY,
                chakraDiameter,
                chakraDiameter
            );
        }

        // Subtle fabric ripple shadow
        const shadowGrad = ctx.createLinearGradient(0, 0, w, 0);
        shadowGrad.addColorStop(0, 'rgba(0,0,0,0.15)');
        shadowGrad.addColorStop(0.3, 'rgba(255,255,255,0.1)');
        shadowGrad.addColorStop(0.6, 'rgba(0,0,0,0.1)');
        shadowGrad.addColorStop(1, 'rgba(255,255,255,0.05)');
        ctx.fillStyle = shadowGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.restore();
    }
}

// ─────────────────────────────────────────────
// 3. Kite Class
// ─────────────────────────────────────────────
class Kite {
    constructor(canvasWidth, canvasHeight) {
        this.reset(canvasWidth, canvasHeight);
    }

    reset(w, h) {
        this.x = randomRange(w * 0.1, w * 0.9);
        this.y = h + randomRange(50, 250);
        this.size = randomRange(18, 38);
        this.vx = randomRange(-0.8, 0.8);
        this.vy = -randomRange(1.2, 2.5);
        this.angle = randomRange(-0.25, 0.25);
        this.wobbleSpeed = randomRange(0.015, 0.035);
        this.timeOffset = randomRange(0, 1000);
        this.active = true;

        this.tailLength = Math.floor(randomRange(8, 16));
        this.tailHistory = [];
        for (let i = 0; i < this.tailLength; i++) {
            this.tailHistory.push({ x: this.x, y: this.y + i * 8 });
        }
    }

    update(time, w, h) {
        this.y += this.vy;
        this.x += Math.sin((time + this.timeOffset) * this.wobbleSpeed) * 0.8 + this.vx;
        this.angle = Math.sin((time + this.timeOffset) * this.wobbleSpeed) * 0.2;

        this.tailHistory.unshift({ x: this.x, y: this.y + this.size });
        if (this.tailHistory.length > this.tailLength) {
            this.tailHistory.pop();
        }

        if (this.y < -150) {
            this.active = false;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        const s = this.size;

        // Top triangle (Saffron)
        ctx.fillStyle = TRICOLOR.saffron.hex;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(-s * 0.75, 0);
        ctx.closePath();
        ctx.fill();

        // Left triangle (White)
        ctx.fillStyle = TRICOLOR.white.hex;
        ctx.beginPath();
        ctx.moveTo(-s * 0.75, 0);
        ctx.lineTo(0, 0);
        ctx.lineTo(0, s);
        ctx.closePath();
        ctx.fill();

        // Right triangle (Navy / Gold accent)
        ctx.fillStyle = TRICOLOR.navy.hex;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, s);
        ctx.closePath();
        ctx.fill();

        // Bottom triangle (Green)
        ctx.fillStyle = TRICOLOR.green.hex;
        ctx.beginPath();
        ctx.moveTo(-s * 0.75, 0);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, s * 0.6);
        ctx.closePath();
        ctx.fill();

        // Frame
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.1);
        ctx.lineTo(0, s * 1.1);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-s * 0.8, 0);
        ctx.quadraticCurveTo(0, -s * 0.4, s * 0.8, 0);
        ctx.stroke();

        ctx.fillStyle = TRICOLOR.saffron.hex;
        ctx.beginPath();
        ctx.arc(0, s, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Tail ribbons
        if (this.tailHistory.length > 1) {
            ctx.save();
            ctx.lineWidth = 2.5;
            for (let i = 0; i < this.tailHistory.length - 1; i++) {
                const p1 = this.tailHistory[i];
                const p2 = this.tailHistory[i + 1];
                const colorMod = i % 3;
                ctx.strokeStyle = colorMod === 0 ? TRICOLOR.saffron.hex : colorMod === 1 ? TRICOLOR.white.hex : TRICOLOR.green.hex;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
            }
            ctx.restore();
        }

        // String
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + s);
        ctx.quadraticCurveTo(this.x + Math.sin(this.y * 0.01) * 40, this.y + 200, this.x + 10, this.y + 500);
        ctx.stroke();
        ctx.restore();
    }
}

// ─────────────────────────────────────────────
// 4. Jet Airshow & Smoke Trail
// ─────────────────────────────────────────────
class SmokeParticle {
    constructor(x, y, color, size, vx, vy) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = size;
        this.vx = vx;
        this.vy = vy;
        this.life = 0;
        this.maxLife = randomRange(40, 75);
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.98;
        this.vy *= 0.98;
        this.size *= 1.015;
        this.life++;
    }

    draw(ctx) {
        const progress = this.life / this.maxLife;
        const alpha = Math.max(0, (1 - progress) * 0.45);
        ctx.fillStyle = `rgba(${this.color.r},${this.color.g},${this.color.b},${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class JetAirshow {
    constructor(w, h) {
        this.active = true;
        this.startX = -100;
        this.startY = randomRange(h * 0.1, h * 0.4);
        this.endX = w + 100;
        this.endY = this.startY + randomRange(-80, 80);

        this.x = this.startX;
        this.y = this.startY;
        this.speed = randomRange(10, 16);

        const angle = Math.atan2(this.endY - this.startY, this.endX - this.startX);
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.angle = angle;

        this.smokeParticles = [];
    }

    update(w, h) {
        this.x += this.vx;
        this.y += this.vy;

        if (this.x < w + 50) {
            const perpX = -Math.sin(this.angle);
            const perpY = Math.cos(this.angle);

            this.smokeParticles.push(new SmokeParticle(
                this.x + perpX * 8, this.y + perpY * 8,
                TRICOLOR.saffron, 6, -this.vx * 0.1 + randomRange(-0.5, 0.5), -this.vy * 0.1 + randomRange(-0.5, 0.5)
            ));

            this.smokeParticles.push(new SmokeParticle(
                this.x, this.y,
                TRICOLOR.white, 6, -this.vx * 0.1 + randomRange(-0.5, 0.5), -this.vy * 0.1 + randomRange(-0.5, 0.5)
            ));

            this.smokeParticles.push(new SmokeParticle(
                this.x - perpX * 8, this.y - perpY * 8,
                TRICOLOR.green, 6, -this.vx * 0.1 + randomRange(-0.5, 0.5), -this.vy * 0.1 + randomRange(-0.5, 0.5)
            ));
        }

        for (let i = 0; i < this.smokeParticles.length; i++) {
            this.smokeParticles[i].update();
        }
        filterInPlace(this.smokeParticles, p => p.life < p.maxLife);

        if (this.x > w + 150 && this.smokeParticles.length === 0) {
            this.active = false;
        }
    }

    draw(ctx) {
        for (let i = 0; i < this.smokeParticles.length; i++) {
            this.smokeParticles[i].draw(ctx);
        }

        if (this.x > -50 && this.x < window.innerWidth + 50) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);

            ctx.fillStyle = '#2C3E50';
            ctx.beginPath();
            ctx.moveTo(18, 0);
            ctx.lineTo(-12, -14);
            ctx.lineTo(-6, -3);
            ctx.lineTo(-16, -6);
            ctx.lineTo(-14, 0);
            ctx.lineTo(-16, 6);
            ctx.lineTo(-6, 3);
            ctx.lineTo(-12, 14);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#00BFFF';
            ctx.beginPath();
            ctx.ellipse(4, 0, 5, 2, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }
}

// ─────────────────────────────────────────────
// 5. Fireworks & Sparkler Burst
// ─────────────────────────────────────────────
class FireworkSpark {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = randomRange(1.5, 7);
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 0;
        this.maxLife = randomRange(25, 55);
        this.size = randomRange(1.5, 4);
        this.gravity = 0.08;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.vx *= 0.96;
        this.vy *= 0.96;
        this.life++;
    }

    draw(ctx) {
        const alpha = Math.max(0, 1 - this.life / this.maxLife);
        ctx.save();
        ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class FireworkBurst {
    constructor(w, h, targetX, targetY) {
        this.x = targetX !== undefined ? targetX : randomRange(w * 0.15, w * 0.85);
        this.targetY = targetY !== undefined ? targetY : randomRange(h * 0.1, h * 0.45);
        this.y = targetY !== undefined ? targetY + randomRange(40, 100) : h + 20;
        this.vy = -randomRange(10, 15);
        this.color = COLOR_LIST[Math.floor(Math.random() * COLOR_LIST.length)];
        this.exploded = false;
        this.sparks = [];
        this.active = true;
    }

    update(w, h) {
        if (!this.exploded) {
            this.y += this.vy;
            if (this.y <= this.targetY || this.vy >= 0) {
                this.exploded = true;
                const numSparks = Math.floor(randomRange(35, 65));
                for (let i = 0; i < numSparks; i++) {
                    const sparkColor = (i % 4 === 0) ? TRICOLOR.gold : (i % 3 === 0) ? TRICOLOR.saffron : (i % 2 === 0) ? TRICOLOR.white : TRICOLOR.green;
                    this.sparks.push(new FireworkSpark(this.x, this.y, sparkColor));
                }
            }
        } else {
            for (let i = 0; i < this.sparks.length; i++) {
                this.sparks[i].update();
            }
            filterInPlace(this.sparks, s => s.life < s.maxLife);
            if (this.sparks.length === 0) {
                this.active = false;
            }
        }
    }

    draw(ctx) {
        if (!this.exploded) {
            ctx.save();
            ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, 0.8)`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            for (let i = 0; i < this.sparks.length; i++) {
                this.sparks[i].draw(ctx);
            }
        }
    }
}

// ─────────────────────────────────────────────
// 6. Fluttering Confetti & Flower Petals
// ─────────────────────────────────────────────
class Petal {
    constructor(w, h) {
        this.reset(w, h);
    }

    reset(w, h) {
        this.x = Math.random() * w;
        this.y = -20;
        this.size = randomRange(5, 12);
        this.color = COLOR_LIST[Math.floor(Math.random() * COLOR_LIST.length)];
        this.vy = randomRange(1.0, 2.2);
        this.vx = randomRange(-0.5, 0.5);
        this.rot = Math.random() * Math.PI * 2;
        this.rotSpeed = randomRange(-0.04, 0.04);
        this.wobbleSpeed = randomRange(0.015, 0.035);
        this.timeOffset = randomRange(0, 100);
        this.active = true;
    }

    update(time, w, h) {
        this.y += this.vy;
        this.x += Math.sin((time + this.timeOffset) * this.wobbleSpeed) * 1.2 + this.vx;
        this.rot += this.rotSpeed;

        if (this.y > h + 30) {
            this.reset(w, h);
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, 0.85)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.size, this.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ─────────────────────────────────────────────
// 7. Ambient Tricolor Glow
// ─────────────────────────────────────────────
class TricolorAmbient {
    draw(ctx, w, h, time) {
        const pulse = Math.sin(time * 0.001) * 0.05 + 0.95;

        const topGrad = ctx.createRadialGradient(w / 2, 0, 0, w / 2, 0, h * 0.45 * pulse);
        topGrad.addColorStop(0, 'rgba(255, 153, 51, 0.25)');
        topGrad.addColorStop(0.5, 'rgba(255, 153, 51, 0.08)');
        topGrad.addColorStop(1, 'rgba(255, 153, 51, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, w, h * 0.5);

        const bottomGrad = ctx.createRadialGradient(w / 2, h, 0, w / 2, h, h * 0.45 * pulse);
        bottomGrad.addColorStop(0, 'rgba(19, 136, 8, 0.25)');
        bottomGrad.addColorStop(0.5, 'rgba(19, 136, 8, 0.08)');
        bottomGrad.addColorStop(1, 'rgba(19, 136, 8, 0)');
        ctx.fillStyle = bottomGrad;
        ctx.fillRect(0, h * 0.5, w, h * 0.5);
    }
}

// ─────────────────────────────────────────────
// Event Module Implementation
// ─────────────────────────────────────────────
const IndependenceDayEvent = {
    id: 'independence-day',
    name: 'Independence Day Overlay',

    init(ctx, width, height, options = {}) {
        options = options && typeof options === 'object' ? options : {};
        const w = Number.isFinite(width) && width > 0 ? width : 800;
        const h = Number.isFinite(height) && height > 0 ? height : 600;
        width = w;
        height = h;
        const isMobile = width < 768;
        this.reducedMotion = Boolean(options.reducedMotion);
        this.maxFlags = safeInt(options.maxFlags, 0, 12, isMobile ? 2 : 3);
        this.maxKites = safeInt(options.maxKites, 0, 20, isMobile ? 3 : 6);
        this.maxJets = safeInt(options.maxJets, 0, 6, isMobile ? 1 : 2);
        this.maxFireworks = safeInt(options.maxFireworks, 0, 10, isMobile ? 2 : 3);
        this.maxPetals = safeInt(options.maxPetals, 0, 80, isMobile ? 16 : 35);
        if (this.reducedMotion) {
            this.maxFlags = Math.min(this.maxFlags, 1);
            this.maxKites = Math.min(this.maxKites, 2);
            this.maxJets = 0;
            this.maxFireworks = 0;
            this.maxPetals = Math.min(this.maxPetals, 10);
        }
        this.showGlow = options.showGlow ?? true;
        this.showWave = options.showWave ?? true;
        this.waveOpacity = typeof options.waveOpacity === 'number' && Number.isFinite(options.waveOpacity)
            ? clamp(options.waveOpacity, 0, 1)
            : 0.65;
        this._lastBurstTime = -Infinity;
        this._width = width;
        this._height = height;

        this.silkWave = new TricolorSilkWave();

        this.flags = [];
        for (let i = 0; i < this.maxFlags; i++) {
            const f = new WavingFlag(width, height);
            f.y = randomRange(height * 0.2, height * 0.8);
            this.flags.push(f);
        }

        this.kites = [];
        for (let i = 0; i < this.maxKites; i++) {
            this.kites.push(new Kite(width, height));
        }

        this.petals = [];
        for (let i = 0; i < this.maxPetals; i++) {
            const p = new Petal(width, height);
            p.y = Math.random() * height;
            this.petals.push(p);
        }

        this.jets = [];
        this.fireworks = [];
        this.ambient = new TricolorAmbient();

        this.lastJetTime = 0;
        this.nextJetDelay = randomRange(2000, 5000);

        this.lastFireworkTime = 0;
        this.nextFireworkDelay = randomRange(1000, 3000);
    },

    resize(width, height) {
        if (Number.isFinite(width) && width > 0) this._width = width;
        if (Number.isFinite(height) && height > 0) this._height = height;
    },

    triggerBurst(x, y) {
        if (this.reducedMotion || !this.fireworks) return 0;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - (this._lastBurstTime || 0) < 120) return 0;
        if (this.fireworks.length >= Math.max(this.maxFireworks || 3, 6)) return 0;
        this._lastBurstTime = now;
        const w = this._width || (typeof window !== 'undefined' ? window.innerWidth : 800);
        const h = this._height || (typeof window !== 'undefined' ? window.innerHeight : 600);
        this.fireworks.push(new FireworkBurst(w, h, x, y));
        return 1;
    },

    update(time, delta, width, height) {
        if (!Number.isFinite(time) || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        // Flags
        if (this.flags.length < this.maxFlags) {
            this.flags.push(new WavingFlag(width, height));
        }
        for (let i = 0; i < this.flags.length; i++) {
            this.flags[i].update(time, width, height);
        }
        filterInPlace(this.flags, f => f.active);

        // Kites
        if (this.kites.length < this.maxKites) {
            this.kites.push(new Kite(width, height));
        }
        for (let i = 0; i < this.kites.length; i++) {
            this.kites[i].update(time, width, height);
        }
        filterInPlace(this.kites, k => k.active);

        // Petals
        for (let i = 0; i < this.petals.length; i++) {
            this.petals[i].update(time, width, height);
        }

        // Jets
        if (time - this.lastJetTime > this.nextJetDelay) {
            if (this.jets.length < this.maxJets) {
                this.jets.push(new JetAirshow(width, height));
            }
            this.lastJetTime = time;
            this.nextJetDelay = randomRange(4000, 8000);
        }
        for (let i = 0; i < this.jets.length; i++) {
            this.jets[i].update(width, height);
        }
        filterInPlace(this.jets, j => j.active);

        // Fireworks
        if (time - this.lastFireworkTime > this.nextFireworkDelay) {
            if (this.fireworks.length < this.maxFireworks) {
                this.fireworks.push(new FireworkBurst(width, height));
            }
            this.lastFireworkTime = time;
            this.nextFireworkDelay = randomRange(1500, 4000);
        }
        for (let i = 0; i < this.fireworks.length; i++) {
            this.fireworks[i].update(width, height);
        }
        filterInPlace(this.fireworks, f => f.active);
    },

    draw(ctx, width, height, time) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        time = Number.isFinite(time) ? time : 0;
        // 1. Ambient Glow
        if (this.showGlow) {
            this.ambient.draw(ctx, width, height, time);
        }

        // 2. Flowing Tricolor Silk Wave
        if (this.showWave && this.silkWave) {
            this.silkWave.draw(ctx, width, height, time, this.waveOpacity);
        }

        // 3. Flower Petals
        for (let i = 0; i < this.petals.length; i++) {
            this.petals[i].draw(ctx);
        }

        // 4. Fluttering Indian Flags
        for (let i = 0; i < this.flags.length; i++) {
            this.flags[i].draw(ctx, time);
        }

        // 5. Kites
        for (let i = 0; i < this.kites.length; i++) {
            this.kites[i].draw(ctx);
        }

        // 6. Airshow Jets
        for (let i = 0; i < this.jets.length; i++) {
            this.jets[i].draw(ctx);
        }

        // 7. Fireworks
        for (let i = 0; i < this.fireworks.length; i++) {
            this.fireworks[i].draw(ctx);
        }
    },

    destroy() {
        this.flags = [];
        this.kites = [];
        this.jets = [];
        this.fireworks = [];
        this.petals = [];
    }
};




// ─── DIWALI EVENT ───
/**
 * 🪔 Diwali Festival of Lights Event Module for Event Overlay
 * Features:
 *  - Grand Aerial Fireworks (Peony, Willow, Crackling Chrysanthemum)
 *  - Traditional Anar (Golden Fountain / Flowerpot)
 *  - Chakri (Ground Spinner) emitting spiral spark vortexes
 *  - Floating & Bottom Diyas (Clay lamps with organic flickering flame and warm glow)
 *  - Akash Kandil (Sky Lanterns drifting upward with gentle wind sway)
 *  - Phuljhadi (Interactive Sparkler cursor emitting starburst sparks)
 *  - Ambient golden embers and festive atmospheric glow
 *
 * @module event-overlay/events/diwali
 */



const DIWALI_COLORS = [
    { r: 255, g: 215, b: 0 },   // Royal Gold
    { r: 255, g: 140, b: 0 },   // Deep Amber / Orange
    { r: 255, g: 69, b: 0 },    // Saffron Fire
    { r: 255, g: 45, b: 85 },   // Festive Crimson Pink
    { r: 0, g: 230, b: 118 },   // Emerald Green
    { r: 0, g: 229, b: 255 },   // Electric Cyan
    { r: 179, g: 136, b: 255 }, // Royal Purple
    { r: 255, g: 248, b: 220 }  // Sparkling White-Yellow
];

const MAX_SPARKS = 850;
const MAX_DIYA_FLAMES = 25;
const MAX_SKY_LANTERNS = 12;

// ─── PARTICLE (Sparks, Embers, Crackles) ───
class SparkParticle {
    constructor(x, y, color, vx, vy, options = {}) {
        this.x = x;
        this.y = y;
        this.prevX = x;
        this.prevY = y;
        this.color = color || DIWALI_COLORS[0];
        this.vx = vx ?? (Math.random() - 0.5) * 8;
        this.vy = vy ?? (Math.random() - 0.5) * 8;
        this.gravity = options.gravity ?? 0.18;
        this.friction = options.friction ?? 0.96;
        this.size = options.size ?? randomRange(1.5, 3.8);
        this.life = 0;
        this.maxLife = options.maxLife ?? randomRange(30, 65);
        this.flicker = options.flicker ?? (Math.random() > 0.4);
        this.trail = options.trail ?? false;
    }

    update() {
        if (this.trail) {
            this.prevX = this.x;
            this.prevY = this.y;
        }

        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.life++;
    }

    draw(ctx) {
        const fade = Math.max(0, 1 - this.life / this.maxLife);
        if (fade <= 0) return;

        let alpha = fade;
        if (this.flicker) {
            // Clamped flicker to avoid violent strobe (WCAG 2.3.1 photosensitive safety)
            alpha *= (0.55 + Math.random() * 0.45);
        }

        ctx.fillStyle = `rgba(${this.color.r},${this.color.g},${this.color.b},${alpha})`;

        // Draw motion streak trail without heap allocations
        if (this.trail) {
            ctx.beginPath();
            ctx.moveTo(this.prevX, this.prevY);
            ctx.lineTo(this.x, this.y);
            ctx.strokeStyle = `rgba(${this.color.r},${this.color.g},${this.color.b},${alpha * 0.45})`;
            ctx.lineWidth = Math.max(0.5, this.size * 0.7);
            ctx.stroke();
        }

        // Draw spark core
        ctx.beginPath();
        ctx.arc(this.x, this.y, Math.max(0.6, this.size * fade), 0, Math.PI * 2);
        ctx.fill();
    }
}

// ─── ROCKET (Aerial Firework Launcher) ───
class Rocket {
    constructor(targetX, targetY, startX, startY, color) {
        this.startX = startX;
        this.startY = startY;
        this.x = startX;
        this.y = startY;
        this.targetX = targetX;
        this.targetY = targetY;
        this.color = color || DIWALI_COLORS[Math.floor(Math.random() * DIWALI_COLORS.length)];
        
        const dx = targetX - startX;
        const dy = targetY - startY;
        const dist = Math.hypot(dx, dy);
        const speed = randomRange(13, 19);

        this.vx = (dx / dist) * speed;
        this.vy = (dy / dist) * speed;
        this.life = 0;
        this.maxLife = Math.max(15, Math.floor(dist / speed));
        this.exploded = false;
        this.sparkTimer = 0;
    }

    update(sparks) {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.05; // slight deceleration
        this.life++;

        // Rocket ascent exhaust trail
        if (sparks.length < MAX_SPARKS && Math.random() > 0.2) {
            sparks.push(new SparkParticle(
                this.x + (Math.random() - 0.5) * 4,
                this.y + (Math.random() - 0.5) * 4,
                { r: 255, g: 200, b: 100 },
                -this.vx * 0.15 + (Math.random() - 0.5) * 1.5,
                -this.vy * 0.15 + (Math.random() - 0.5) * 1.5,
                { size: randomRange(1.2, 2.5), maxLife: randomRange(12, 24), gravity: 0.1 }
            ));
        }

        if (this.life >= this.maxLife || this.y <= this.targetY) {
            this.explode(sparks);
            this.exploded = true;
        }
    }

    explode(sparks) {
        const burstType = Math.random();
        const burstCount = Math.floor(randomRange(55, 90));
        const color = this.color;
        const secondaryColor = DIWALI_COLORS[Math.floor(Math.random() * DIWALI_COLORS.length)];

        if (burstType < 0.45) {
            // 1. Classic Peony / Chrysanthemum (Spherical burst with crackle)
            for (let i = 0; i < burstCount; i++) {
                if (sparks.length >= MAX_SPARKS) break;
                const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.3;
                const speed = randomRange(3.5, 9.5);
                const col = Math.random() > 0.3 ? color : secondaryColor;
                sparks.push(new SparkParticle(
                    this.x,
                    this.y,
                    col,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed,
                    {
                        size: randomRange(2.0, 3.8),
                        maxLife: randomRange(40, 75),
                        gravity: 0.12,
                        friction: 0.94,
                        flicker: true,
                        trail: true
                    }
                ));
            }
        } else if (burstType < 0.75) {
            // 2. Willow / Kamuro (Heavy gold drooping waterfall trail)
            const willowColor = { r: 255, g: 220, b: 120 };
            for (let i = 0; i < burstCount; i++) {
                if (sparks.length >= MAX_SPARKS) break;
                const angle = Math.random() * Math.PI * 2;
                const speed = randomRange(2.0, 7.5);
                sparks.push(new SparkParticle(
                    this.x,
                    this.y,
                    willowColor,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed * 0.8,
                    {
                        size: randomRange(2.2, 4.0),
                        maxLife: randomRange(60, 100),
                        gravity: 0.22,
                        friction: 0.92,
                        flicker: true,
                        trail: true
                    }
                ));
            }
        } else {
            // 3. Ring / Starburst
            for (let i = 0; i < burstCount; i++) {
                if (sparks.length >= MAX_SPARKS) break;
                const angle = (Math.PI * 2 * i) / burstCount;
                const speed = randomRange(6.0, 8.5);
                sparks.push(new SparkParticle(
                    this.x,
                    this.y,
                    secondaryColor,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed,
                    {
                        size: randomRange(1.8, 3.2),
                        maxLife: randomRange(35, 60),
                        gravity: 0.08,
                        friction: 0.96,
                        flicker: false,
                        trail: false
                    }
                ));
            }
        }
    }

    draw(ctx) {
        if (this.exploded) return;
        ctx.fillStyle = `rgb(${this.color.r},${this.color.g},${this.color.b})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ─── ANAR (Fountain / Flowerpot Cracker) ───
class AnarFountain {
    constructor(x, y, colors) {
        this.x = x;
        this.y = y;
        this.colors = colors || DIWALI_COLORS;
        this.active = true;
        this.life = 0;
        this.maxLife = randomRange(220, 360);
    }

    update(sparks) {
        this.life++;
        if (this.life >= this.maxLife) {
            this.active = false;
            return;
        }

        // Height curve: starts small, surges, then gently dies down
        const progress = this.life / this.maxLife;
        const intensity = Math.sin(progress * Math.PI);
        const particlesToEmit = Math.floor(randomRange(4, 9) * intensity);

        for (let i = 0; i < particlesToEmit; i++) {
            if (sparks.length >= MAX_SPARKS) break;
            const color = this.colors[Math.floor(Math.random() * this.colors.length)];
            const spreadX = (Math.random() - 0.5) * 4.5;
            const shootSpeed = -randomRange(10, 22) * intensity;
            
            sparks.push(new SparkParticle(
                this.x + (Math.random() - 0.5) * 8,
                this.y - 10,
                color,
                spreadX,
                shootSpeed,
                {
                    size: randomRange(1.5, 3.5),
                    maxLife: randomRange(35, 65),
                    gravity: 0.38,
                    friction: 0.97,
                    flicker: true,
                    trail: false
                }
            ));
        }
    }

    draw(ctx) {
        // Draw decorative clay cone for Anar at the base
        const w = 26;
        const h = 34;
        ctx.save();
        ctx.translate(this.x, this.y);

        // Cone body
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.lineTo(-w / 2, 0);
        ctx.lineTo(w / 2, 0);
        ctx.closePath();
        ctx.fill();

        // Golden rim bands
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Tip glow
        const glow = ctx.createRadialGradient(0, -h, 2, 0, -h, 18);
        glow.addColorStop(0, 'rgba(255, 230, 150, 0.9)');
        glow.addColorStop(1, 'rgba(255, 140, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -h, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// ─── CHAKRI (Ground Spinner) ───
class ChakriSpinner {
    constructor(x, y, colors) {
        this.x = x;
        this.y = y;
        this.colors = colors || DIWALI_COLORS;
        this.angle = 0;
        this.speed = randomRange(0.25, 0.45);
        this.life = 0;
        this.maxLife = randomRange(200, 320);
        this.active = true;
    }

    update(sparks) {
        this.life++;
        this.angle += this.speed;

        if (this.life >= this.maxLife) {
            this.active = false;
            return;
        }

        // Emit spiral tangential sparks
        const arms = 3;
        for (let a = 0; a < arms; a++) {
            if (sparks.length >= MAX_SPARKS) break;
            const currentAngle = this.angle + (Math.PI * 2 * a) / arms;
            const tangent = currentAngle + Math.PI / 2;
            const tangentialSpeed = randomRange(4.5, 9.5);
            const color = this.colors[a % this.colors.length];

            const spawnDist = 14;
            const sx = this.x + Math.cos(currentAngle) * spawnDist;
            const sy = this.y + Math.sin(currentAngle) * spawnDist;

            sparks.push(new SparkParticle(
                sx,
                sy,
                color,
                Math.cos(tangent) * tangentialSpeed,
                Math.sin(tangent) * tangentialSpeed,
                {
                    size: randomRange(1.8, 3.4),
                    maxLife: randomRange(25, 45),
                    gravity: 0.15,
                    friction: 0.95,
                    flicker: true,
                    trail: true
                }
            ));
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Center hub
        ctx.fillStyle = '#FF8C00';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }
}

// ─── DIYA (Clay Lamp with Flickering Flame) ───
class DiyaLamp {
    constructor(x, y, scale = 1.0) {
        this.x = x;
        this.y = y;
        this.scale = scale;
        this.flickerPhase = Math.random() * Math.PI * 2;
        this.flickerSpeed = randomRange(0.08, 0.16);
    }

    draw(ctx, time) {
        const s = this.scale;
        const x = this.x;
        const y = this.y;

        this.flickerPhase += this.flickerSpeed;
        const flameFlutter = Math.sin(this.flickerPhase) * 1.5 + (Math.random() - 0.5) * 1.0;
        const flameHeight = (18 + Math.sin(time * 0.006 + this.flickerPhase) * 3) * s;

        ctx.save();
        ctx.translate(x, y);

        // 1. Ambient Warm Glow
        const glowRadius = (45 + Math.sin(this.flickerPhase) * 6) * s;
        const glow = ctx.createRadialGradient(0, -flameHeight * 0.5, 3 * s, 0, -flameHeight * 0.5, glowRadius);
        glow.addColorStop(0, 'rgba(255, 200, 50, 0.45)');
        glow.addColorStop(0.5, 'rgba(255, 120, 20, 0.15)');
        glow.addColorStop(1, 'rgba(255, 60, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -flameHeight * 0.5, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // 2. Terracotta Clay Bowl
        ctx.beginPath();
        ctx.ellipse(0, 0, 20 * s, 10 * s, 0, 0, Math.PI);
        ctx.fillStyle = '#8B4513';
        ctx.fill();
        ctx.strokeStyle = '#D2691E';
        ctx.lineWidth = 2 * s;
        ctx.stroke();

        // Diya rim
        ctx.beginPath();
        ctx.ellipse(0, 0, 20 * s, 4 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#CD853F';
        ctx.fill();
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 1 * s;
        ctx.stroke();

        // 3. Flame
        // Outer Orange Flame
        ctx.beginPath();
        ctx.moveTo(-5 * s, 0);
        ctx.quadraticCurveTo(-6 * s, -flameHeight * 0.6, flameFlutter, -flameHeight);
        ctx.quadraticCurveTo(6 * s, -flameHeight * 0.6, 5 * s, 0);
        ctx.closePath();
        ctx.fillStyle = '#FF4500';
        ctx.fill();

        // Inner Golden Yellow Flame
        ctx.beginPath();
        ctx.moveTo(-3 * s, 0);
        ctx.quadraticCurveTo(-3.5 * s, -flameHeight * 0.5, flameFlutter * 0.7, -flameHeight * 0.85);
        ctx.quadraticCurveTo(3.5 * s, -flameHeight * 0.5, 3 * s, 0);
        ctx.closePath();
        ctx.fillStyle = '#FFD700';
        ctx.fill();

        // Core White-Hot Wick
        ctx.beginPath();
        ctx.ellipse(0, -2 * s, 1.8 * s, 3.5 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.restore();
    }
}

// ─── AKASH KANDIL (Sky Lantern) ───
class SkyLantern {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.x = randomRange(width * 0.08, width * 0.92);
        this.y = height + randomRange(20, 100);
        this.speedY = randomRange(0.65, 1.35);
        this.swayAngle = Math.random() * Math.PI * 2;
        this.swaySpeed = randomRange(0.015, 0.03);
        this.size = randomRange(16, 26);
        this.color = Math.random() > 0.4 ? { r: 255, g: 140, b: 0 } : { r: 255, g: 45, b: 85 };
        this.active = true;
    }

    update() {
        this.y -= this.speedY;
        this.swayAngle += this.swaySpeed;
        this.x += Math.sin(this.swayAngle) * 0.65;

        if (this.y < -60) {
            this.active = false;
        }
    }

    draw(ctx) {
        const w = this.size;
        const h = this.size * 1.35;
        const x = this.x;
        const y = this.y;

        ctx.save();
        ctx.translate(x, y);

        // Lantern Ambient Glow
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 1.6);
        glow.addColorStop(0, `rgba(${this.color.r},${this.color.g},${this.color.b},0.65)`);
        glow.addColorStop(1, 'rgba(255,100,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, w * 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Lantern Paper Body (Trapezoid / rounded rectangle)
        ctx.beginPath();
        ctx.moveTo(-w * 0.4, -h * 0.5);
        ctx.lineTo(w * 0.4, -h * 0.5);
        ctx.lineTo(w * 0.55, h * 0.5);
        ctx.lineTo(-w * 0.55, h * 0.5);
        ctx.closePath();

        const bodyGrad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
        bodyGrad.addColorStop(0, `rgba(${this.color.r},${this.color.g},${this.color.b},0.88)`);
        bodyGrad.addColorStop(1, 'rgba(255, 230, 140, 0.95)');
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Bamboo rim
        ctx.strokeStyle = '#B8860B';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Inner glowing flame
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, h * 0.35, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// ─── DIWALI EVENT ENGINE MODULE ───
const DiwaliEvent = {
    id: 'diwali',
    name: 'Diwali Festival of Lights',

    init(ctxOrEngine, widthOrOptions = {}, height, options = {}) {
        const isFourArg = typeof widthOrOptions === 'number';
        const width = isFourArg ? widthOrOptions : (typeof window !== 'undefined' ? window.innerWidth : 1200);
        const resolvedOpts = isFourArg ? options : widthOrOptions;
        this.engine = isFourArg ? null : ctxOrEngine;
        options = resolvedOpts && typeof resolvedOpts === 'object' ? resolvedOpts : {};
        this.options = options;
        this.sparks = [];
        this.rockets = [];
        this.fountains = [];
        this.spinners = [];
        this.diyas = [];
        this.skyLanterns = [];

        const isMobile = Number.isFinite(width) && width > 0 && width < 768;
        this.reducedMotion = Boolean(options.reducedMotion);
        this.maxSparks = this.reducedMotion ? 120 : (isMobile ? 420 : MAX_SPARKS);
        this._lastBurstTime = -Infinity;

        // Configuration
        this.colors = normalizeRgbColors(options.colors, DIWALI_COLORS);
        this.enableFireworks = this.reducedMotion ? false : (options.enableFireworks !== false);
        this.enableDiyas = options.enableDiyas !== false;
        this.enableFountains = this.reducedMotion ? false : (options.enableFountains !== false);
        this.enableSpinners = this.reducedMotion ? false : (options.enableSpinners !== false);
        this.enableLanterns = options.enableLanterns !== false;
        this.sparklerCursor = this.reducedMotion ? false : (options.sparklerCursor !== false);

        // Timers
        this.lastRocketTime = 0;
        this.nextRocketDelay = randomRange(500, 1400);
        this.lastFountainTime = 0;
        this.nextFountainDelay = randomRange(3500, 6000);
        this.lastSpinnerTime = 0;
        this.nextSpinnerDelay = randomRange(4500, 8000);
        this.lastLanternTime = 0;
        this.nextLanternDelay = randomRange(1200, 3000);

        // Pointer tracking for interactive Phuljhadi (Sparkler)
        this.lastPointer = null;
        this.handlePointerMove = (e) => {
            if (!this.sparklerCursor) return;
            const x = e.clientX;
            const y = e.clientY;
            this.emitSparkler(x, y);
            this.lastPointer = { x, y };
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
        }
    },

    resize(width, height) {
        const w = width || (typeof window !== 'undefined' ? window.innerWidth : 1200);
        const h = height || (typeof window !== 'undefined' ? window.innerHeight : 800);

        // Build bottom diya garland
        if (this.enableDiyas) {
            this.diyas = [];
            const diyaCount = Math.min(MAX_DIYA_FLAMES, Math.max(5, Math.floor(w / 80)));
            const step = w / diyaCount;
            for (let i = 0; i < diyaCount; i++) {
                const x = step * i + step * 0.5 + (Math.random() - 0.5) * 12;
                const y = h - 16;
                this.diyas.push(new DiyaLamp(x, y, 0.85 + Math.random() * 0.25));
            }
        }
    },

    emitSparkler(x, y) {
        if (this.reducedMotion || this.sparks.length >= (this.maxSparks || MAX_SPARKS)) return;
        const sparkCount = Math.floor(randomRange(2, 5));
        for (let i = 0; i < sparkCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = randomRange(1.8, 5.5);
            const color = this.colors[Math.floor(Math.random() * this.colors.length)];
            this.sparks.push(new SparkParticle(
                x,
                y,
                color,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                {
                    size: randomRange(1.5, 3.2),
                    maxLife: randomRange(18, 38),
                    gravity: 0.12,
                    friction: 0.94,
                    flicker: true,
                    trail: false
                }
            ));
        }
    },

    triggerBurst(x, y) {
        if (this.reducedMotion) return 0;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - (this._lastBurstTime || 0) < 120) return 0;
        this._lastBurstTime = now;
        const cap = this.maxSparks || MAX_SPARKS;
        // Direct tap/click triggers instant aerial burst + launches rocket
        const color = this.colors[Math.floor(Math.random() * this.colors.length)];
        const burstCount = Math.floor(randomRange(60, 95));
        let emitted = 0;

        for (let i = 0; i < burstCount; i++) {
            if (this.sparks.length >= cap) break;
            const angle = Math.random() * Math.PI * 2;
            const speed = randomRange(2.5, 9.0);
            this.sparks.push(new SparkParticle(
                x,
                y,
                color,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                {
                    size: randomRange(2.0, 4.0),
                    maxLife: randomRange(35, 75),
                    gravity: 0.15,
                    friction: 0.93,
                    flicker: true,
                    trail: true
                }
            ));
            emitted++;
        }
        return emitted;
    },

    update(time, delta, width, height) {
        const w = width;
        const h = height;

        // 1. Spawning Sky Rockets
        if (this.enableFireworks && time - this.lastRocketTime > this.nextRocketDelay) {
            const targetX = randomRange(w * 0.15, w * 0.85);
            const targetY = randomRange(h * 0.12, h * 0.52);
            const startX = randomRange(w * 0.25, w * 0.75);
            const startY = h + 10;
            this.rockets.push(new Rocket(targetX, targetY, startX, startY));
            this.lastRocketTime = time;
            this.nextRocketDelay = randomRange(600, 1600);
        }

        // 2. Spawning Anar Fountains (Bottom left & right)
        if (this.enableFountains && time - this.lastFountainTime > this.nextFountainDelay) {
            const isLeft = Math.random() > 0.5;
            const fx = isLeft ? randomRange(w * 0.08, w * 0.25) : randomRange(w * 0.75, w * 0.92);
            this.fountains.push(new AnarFountain(fx, h - 18, this.colors));
            this.lastFountainTime = time;
            this.nextFountainDelay = randomRange(3500, 7000);
        }

        // 3. Spawning Chakri Ground Spinners
        if (this.enableSpinners && time - this.lastSpinnerTime > this.nextSpinnerDelay) {
            const cx = randomRange(w * 0.2, w * 0.8);
            this.spinners.push(new ChakriSpinner(cx, h - 30, this.colors));
            this.lastSpinnerTime = time;
            this.nextSpinnerDelay = randomRange(5000, 9500);
        }

        // 4. Spawning Sky Lanterns
        if (this.enableLanterns && time - this.lastLanternTime > this.nextLanternDelay) {
            if (this.skyLanterns.length < MAX_SKY_LANTERNS) {
                this.skyLanterns.push(new SkyLantern(w, h));
            }
            this.lastLanternTime = time;
            this.nextLanternDelay = randomRange(1400, 3200);
        }

        // Update Rockets
        for (let i = 0; i < this.rockets.length; i++) {
            this.rockets[i].update(this.sparks);
        }
        filterInPlace(this.rockets, (r) => !r.exploded);

        // Update Fountains
        for (let i = 0; i < this.fountains.length; i++) {
            this.fountains[i].update(this.sparks);
        }
        filterInPlace(this.fountains, (f) => f.active);

        // Update Spinners
        for (let i = 0; i < this.spinners.length; i++) {
            this.spinners[i].update(this.sparks);
        }
        filterInPlace(this.spinners, (s) => s.active);

        // Update Sky Lanterns
        for (let i = 0; i < this.skyLanterns.length; i++) {
            this.skyLanterns[i].update();
        }
        filterInPlace(this.skyLanterns, (l) => l.active);

        // Update Sparks
        for (let i = 0; i < this.sparks.length; i++) {
            this.sparks[i].update();
        }
        filterInPlace(this.sparks, (p) => p.life < p.maxLife);
    },

    draw(ctx, width, height, time) {
        // 1. Draw Sky Lanterns (soft floating lights)
        if (this.enableLanterns) {
            for (let i = 0; i < this.skyLanterns.length; i++) {
                this.skyLanterns[i].draw(ctx);
            }
        }

        // 2. Draw Fountains cones
        for (let i = 0; i < this.fountains.length; i++) {
            this.fountains[i].draw(ctx);
        }

        // 3. Draw Spinners hub
        for (let i = 0; i < this.spinners.length; i++) {
            this.spinners[i].draw(ctx);
        }

        // 4. Draw Rockets ascending heads
        for (let i = 0; i < this.rockets.length; i++) {
            this.rockets[i].draw(ctx);
        }

        // 5. Draw All Sparks with Additive Blending for Intense Brilliant Glow
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < this.sparks.length; i++) {
            this.sparks[i].draw(ctx);
        }
        ctx.restore();

        // 6. Draw Bottom Garland of Diyas
        if (this.enableDiyas) {
            for (let i = 0; i < this.diyas.length; i++) {
                this.diyas[i].draw(ctx, time);
            }
        }
    },

    destroy() {
        if (typeof window !== 'undefined' && this.handlePointerMove) {
            window.removeEventListener('pointermove', this.handlePointerMove);
        }
        this.sparks = [];
        this.rockets = [];
        this.fountains = [];
        this.spinners = [];
        this.diyas = [];
        this.skyLanterns = [];
    }
};




// ─── CHRISTMAS EVENT ───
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



function pumpkin(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = '#557349';
    ctx.fillRect(-2, -22, 5, 10);
    for (const offset of [-8, 8, 0]) {
        ctx.fillStyle = offset ? '#d75216' : '#ff922b';
        ctx.beginPath();
        ctx.ellipse(offset, 0, 11, 15, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = '#321632';
    ctx.beginPath();
    for (const eye of [-7, 7]) {
        ctx.moveTo(eye, -9);
        ctx.lineTo(eye + 4, -2);
        ctx.lineTo(eye - 4, -2);
        ctx.closePath();
    }
    ctx.moveTo(-11, 3);
    ctx.quadraticCurveTo(0, 18, 11, 3);
    ctx.lineTo(3, 6);
    ctx.lineTo(2, 4);
    ctx.lineTo(-2, 4);
    ctx.lineTo(-3, 6);
    ctx.fill();
    ctx.restore();
}

function bat(ctx, x, y, lift) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#321545';
    ctx.strokeStyle = '#bc91ee';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(0, -4);
    ctx.lineTo(4, -7);
    ctx.lineTo(4, -2);
    ctx.quadraticCurveTo(12, lift - 5, 21, lift);
    ctx.quadraticCurveTo(14, 0, 14, 5);
    ctx.quadraticCurveTo(6, 2, 0, 10);
    ctx.quadraticCurveTo(-6, 2, -14, 5);
    ctx.quadraticCurveTo(-14, 0, -21, lift);
    ctx.quadraticCurveTo(-12, lift - 5, -4, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

const HalloweenEvent = {
    id: 'halloween',
    name: 'Halloween',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableBats !== false) {
            const count = width < 600 ? 3 : 7;
            for (let i = 0; i < count; i++) {
                const x = ((i + 0.5) / count * (width + 48) + t * (32 + i * 4)) % (width + 48) - 24;
                const y = 26 + height * (0.05 + 0.07 * (i % 3)) + 13 * Math.sin(t + i);
                bat(ctx, x, y, -7 + 6 * Math.sin(8 * t + i));
            }
        }
        if (opts.enablePumpkins !== false) {
            const size = width < 600 ? 1 : 1.5;
            for (const x of [32 * size, width - 32 * size]) {
                pumpkin(ctx, x, height - 92, size);
                pumpkin(ctx, x < width / 2 ? x * 2 : x - 32 * size, height - 84, size * 0.65);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawClock(ctx, x, y, r, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
        ctx.stroke();
    }
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 0.4 - Math.PI / 2) * r * 0.48, Math.sin(t * 0.4 - Math.PI / 2) * r * 0.48);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 2.2 - Math.PI / 2) * r * 0.72, Math.sin(t * 2.2 - Math.PI / 2) * r * 0.72);
    ctx.stroke();
    ctx.restore();
}

const NYE_COLORS = ['#fbbf24', '#f8fafc', '#38bdf8', '#f472b6', '#a78bfa'];

const NewYearsEveEvent = {
    id: 'new-years-eve',
    name: "New Year's Eve",
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableClock !== false) {
            const r = width < 600 ? 24 : 34;
            drawClock(ctx, width - r - 24, r + 24, r, t);
        }
        if (opts.enableConfetti !== false) {
            const count = width < 600 ? 18 : 34;
            for (let i = 0; i < count; i++) {
                const x = ((i * 73) % width) + Math.sin(t * 1.4 + i) * 18;
                const y = (i * 41 + t * (48 + (i % 5) * 9)) % (height + 24) - 12;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(t * (1.2 + (i % 3) * 0.4) + i);
                ctx.fillStyle = NYE_COLORS[i % NYE_COLORS.length];
                ctx.fillRect(-5, -2.5, 10, 5);
                ctx.restore();
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawLantern(ctx, x, y, s, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.scale(s, s);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.strokeRect(-7, -17, 14, 4);
    ctx.strokeRect(-7, 13, 14, 4);
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.lineTo(0, 29);
    ctx.stroke();
    ctx.restore();
}

function drawEnvelope(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-9, -12, 18, 24);
    ctx.strokeRect(-9, -12, 18, 24);
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(0, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const LunarNewYearEvent = {
    id: 'lunar-new-year',
    name: 'Lunar New Year',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableLanterns !== false) {
            const count = width < 600 ? 3 : 5;
            for (let i = 0; i < count; i++) {
                const x = (i + 0.5) * (width / count);
                drawLantern(ctx, x, 42 + (i % 2) * 14, width < 600 ? 0.85 : 1.05, Math.sin(t * 1.4 + i) * 0.12);
            }
        }
        if (opts.enableEnvelopes !== false) {
            const count = width < 600 ? 6 : 12;
            for (let i = 0; i < count; i++) {
                const x = ((i * 113 + 30) % width) + Math.sin(t + i) * 14;
                const y = (i * 89 + t * (34 + (i % 4) * 6)) % (height + 40) - 20;
                drawEnvelope(ctx, x, y, Math.sin(t * 1.6 + i) * 0.25);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawStar(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : r * 0.35;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

const EidAlFitrEvent = {
    id: 'eid-al-fitr',
    name: 'Eid al-Fitr',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableCrescent !== false) {
            const r = width < 600 ? 22 : 34;
            const cx = width - r - 28;
            const cy = r + 26;
            ctx.save();
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(cx + r * 0.32, cy - r * 0.12, r * 0.86, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        if (opts.enableStars !== false) {
            const count = width < 600 ? 14 : 26;
            for (let i = 0; i < count; i++) {
                const x = (i * 97 + 25) % width;
                const y = (i * 53 + 18) % (height * 0.65);
                const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(t * (1.2 + (i % 3) * 0.5) + i));
                drawStar(ctx, x, y, 4 + (i % 3) * 2.2, twinkle);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawHeart(ctx, x, y, s, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(0, 3, -10, -4, -10, -10);
    ctx.bezierCurveTo(-10, -16, -2, -18, 0, -11);
    ctx.bezierCurveTo(2, -18, 10, -16, 10, -10);
    ctx.bezierCurveTo(10, -4, 0, 3, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

const HEART_COLORS = ['#fb7185', '#f43f5e', '#f472b6', '#fda4af'];

const ValentinesDayEvent = {
    id: 'valentines-day',
    name: "Valentine's Day",
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableHearts === false) return;
        const count = width < 600 ? 12 : 22;
        for (let i = 0; i < count; i++) {
            const x = ((i * 83 + 20) % width) + Math.sin(t * 1.3 + i) * 16;
            const y = height - ((i * 67 + t * (28 + (i % 4) * 7)) % (height + 40)) + 20;
            const s = 0.75 + (i % 3) * 0.3;
            drawHeart(ctx, x, y, s, HEART_COLORS[i % HEART_COLORS.length], 0.85);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawEgg(ctx, x, y, s, base, stripe, bob) {
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s, s);
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.lineTo(11, -2);
    ctx.moveTo(-9, 6);
    ctx.lineTo(9, 6);
    ctx.stroke();
    ctx.restore();
}

const EGG_PALETTES = [
    ['#fbcfe8', '#db2777'],
    ['#bfdbfe', '#2563eb'],
    ['#fef08a', '#ca8a04'],
    ['#bbf7d0', '#16a34a']
];

const EasterEvent = {
    id: 'easter',
    name: 'Easter',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableEggs === false) return;
        const count = width < 600 ? 4 : 6;
        const s = width < 600 ? 0.9 : 1.15;
        for (let i = 0; i < count; i++) {
            const x = 36 + (i / (count - 1)) * (width - 72);
            const [base, stripe] = EGG_PALETTES[i % EGG_PALETTES.length];
            drawEgg(ctx, x, height - 86, s, base, stripe, Math.sin(t * 2 + i) * 4);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawMask(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(-10, -14, 0, -4);
    ctx.quadraticCurveTo(10, -14, 22, -4);
    ctx.quadraticCurveTo(18, 12, 0, 8);
    ctx.quadraticCurveTo(-18, 12, -22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-9, -1, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -1, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const STREAMER_COLORS = ['#ec4899', '#a855f7', '#facc15', '#22d3ee'];

const CarnivalEvent = {
    id: 'carnival',
    name: 'Carnival',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableStreamers !== false) {
            const count = width < 600 ? 6 : 10;
            for (let i = 0; i < count; i++) {
                const x = (i + 0.5) * (width / count);
                ctx.save();
                ctx.strokeStyle = STREAMER_COLORS[i % STREAMER_COLORS.length];
                ctx.lineWidth = 3;
                ctx.beginPath();
                for (let y = 0; y <= 90; y += 10) {
                    const dx = Math.sin(t * 2.4 + i + y * 0.08) * 10;
                    if (y === 0) ctx.moveTo(x + dx, y);
                    else ctx.lineTo(x + dx, y);
                }
                ctx.stroke();
                ctx.restore();
            }
        }
        if (opts.enableMasks !== false) {
            drawMask(ctx, 56, height - 92, width < 600 ? 0.85 : 1.1, '#9333ea');
            drawMask(ctx, width - 56, height - 92, width < 600 ? 0.85 : 1.1, '#db2777');
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawKite(ctx, x, y, s, color, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(8, 28, -4, 38);
    ctx.stroke();
    ctx.restore();
}

const KITE_COLORS = ['#f97316', '#ef4444', '#eab308', '#06b6d4', '#a855f7'];

const MakarSankrantiEvent = {
    id: 'makar-sankranti',
    name: 'Makar Sankranti',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableKites === false) return;
        const count = width < 600 ? 4 : 8;
        for (let i = 0; i < count; i++) {
            const x = ((i + 0.5) / count) * width + Math.sin(t * 1.1 + i) * 20;
            const y = 70 + (i % 3) * (height * 0.14) + Math.cos(t * 1.5 + i) * 14;
            drawKite(ctx, x, y, width < 600 ? 0.8 : 1.05, KITE_COLORS[i % KITE_COLORS.length], Math.sin(t * 1.8 + i) * 0.25);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawMandala(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.45)' : 'rgba(236, 72, 153, 0.45)';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65, r * 0.3, r * 0.13, a, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawDandiyaPair(ctx, x, y, swing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, 16);
    ctx.lineTo(14 + swing * 6, -16);
    ctx.stroke();
    ctx.strokeStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(18, 16);
    ctx.lineTo(-14 - swing * 6, -16);
    ctx.stroke();
    ctx.restore();
}

const NavratriEvent = {
    id: 'navratri',
    name: 'Navratri',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enablePatterns !== false) {
            drawMandala(ctx, 56, 56, width < 600 ? 28 : 40, t * 0.5);
            drawMandala(ctx, width - 56, 56, width < 600 ? 28 : 40, -t * 0.5);
        }
        if (opts.enableDandiya !== false) {
            const swing = Math.sin(t * 3.2);
            drawDandiyaPair(ctx, 56, height - 92, swing);
            drawDandiyaPair(ctx, width - 56, height - 92, -swing);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawDhak(ctx, x, y, s, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(s, s);
    ctx.fillStyle = '#9a3412';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-22, -11, 44, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(-22, 0, 4, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(22, 0, 4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const FLOWER_COLORS = ['#ef4444', '#f97316', '#fde047', '#fda4af'];

const DurgaPujaEvent = {
    id: 'durga-puja',
    name: 'Durga Puja',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableFlowers !== false) {
            const count = width < 600 ? 12 : 24;
            for (let i = 0; i < count; i++) {
                const x = ((i * 79) % width) + Math.sin(t + i) * 18;
                const y = (i * 53 + t * (26 + (i % 4) * 6)) % (height + 30) - 15;
                ctx.save();
                ctx.fillStyle = FLOWER_COLORS[i % FLOWER_COLORS.length];
                ctx.beginPath();
                ctx.arc(x, y, 4 + (i % 2) * 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        if (opts.enableDhak !== false) {
            const s = width < 600 ? 0.85 : 1.1;
            drawDhak(ctx, 56, height - 92, s, Math.sin(t * 2.5) * 0.12);
            drawDhak(ctx, width - 56, height - 92, s, -Math.sin(t * 2.5) * 0.12);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawBow(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, -26);
    ctx.lineTo(4, 26);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.restore();
}

const DussehraEvent = {
    id: 'dussehra',
    name: 'Dussehra',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableTrails !== false) {
            const count = width < 600 ? 12 : 22;
            for (let i = 0; i < count; i++) {
                const progress = (t * 0.35 + i / count) % 1;
                const x = progress * width;
                const y = 60 + (i % 5) * 42 + Math.sin(progress * Math.PI * 2 + i) * 16;
                ctx.save();
                ctx.globalAlpha = 1 - Math.abs(progress - 0.5) * 1.4;
                ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#fde68a';
                ctx.beginPath();
                ctx.arc(x, y, 2.5 + (i % 2), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        if (opts.enableBow !== false) {
            drawBow(ctx, 48, height - 96, width < 600 ? 0.8 : 1.05);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawModak(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(16, 0, 12, 12);
    ctx.quadraticCurveTo(0, 18, -12, 12);
    ctx.quadraticCurveTo(-16, 0, 0, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

const GaneshChaturthiEvent = {
    id: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableMarigolds !== false) {
            const count = width < 600 ? 12 : 24;
            for (let i = 0; i < count; i++) {
                const x = ((i * 89 + 15) % width) + Math.sin(t + i) * 14;
                const y = (i * 61 + t * (28 + (i % 4) * 5)) % (height + 30) - 15;
                ctx.save();
                ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
                ctx.beginPath();
                ctx.arc(x, y, 4.5 + (i % 2) * 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        if (opts.enableModaks !== false) {
            const s = width < 600 ? 0.85 : 1.1;
            drawModak(ctx, 48, height - 92, s);
            drawModak(ctx, width - 48, height - 92, s);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawFeather(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(0, -3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const KrishnaJanmashtamiEvent = {
    id: 'krishna-janmashtami',
    name: 'Krishna Janmashtami',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableFlute !== false) {
            ctx.save();
            ctx.translate(width / 2, 34);
            ctx.rotate(-0.08);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(-58, -4, 116, 8);
            ctx.fillStyle = '#451a03';
            for (let i = -30; i <= 30; i += 15) {
                ctx.beginPath();
                ctx.arc(i, 0, 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
        if (opts.enableFeathers !== false) {
            const count = width < 600 ? 6 : 12;
            for (let i = 0; i < count; i++) {
                const x = ((i * 101 + 24) % width) + Math.sin(t * 1.2 + i) * 18;
                const y = (i * 71 + t * (22 + (i % 3) * 6)) % (height + 36) - 18;
                drawFeather(ctx, x, y, width < 600 ? 0.8 : 1.0, Math.sin(t + i) * 0.4);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

const POOKALAM_COLORS = ['#f97316', '#facc15', '#ec4899', '#22c55e', '#fef3c7'];

function drawPookalam(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let ring = 0; ring < 3; ring++) {
        const rr = r * (1 - ring * 0.28);
        const petals = 12 - ring * 2;
        ctx.fillStyle = POOKALAM_COLORS[ring % POOKALAM_COLORS.length];
        for (let i = 0; i < petals; i++) {
            const a = (i / petals) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * rr * 0.65, Math.sin(a) * rr * 0.65, rr * 0.22, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const OnamEvent = {
    id: 'onam',
    name: 'Onam',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enablePookalam === false) return;
        const r = width < 600 ? 28 : 42;
        drawPookalam(ctx, r + 20, height - r - 56, r, t * 0.25);
        drawPookalam(ctx, width - r - 20, height - r - 56, r, -t * 0.25);
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

const LohriEvent = {
    id: 'lohri',
    name: 'Lohri',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        const cx = width / 2;
        const baseY = height - 76;
        if (opts.enableBonfire !== false) {
            const flicker = Math.sin(t * 7) * 5;
            ctx.save();
            ctx.fillStyle = '#78350f';
            ctx.fillRect(cx - 26, baseY, 52, 8);
            ctx.fillStyle = '#ea580c';
            ctx.beginPath();
            ctx.moveTo(cx - 22, baseY);
            ctx.quadraticCurveTo(cx - 8, baseY - 38 + flicker, cx, baseY - 46 - flicker);
            ctx.quadraticCurveTo(cx + 8, baseY - 38 - flicker, cx + 22, baseY);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(cx - 12, baseY);
            ctx.quadraticCurveTo(cx, baseY - 26 + flicker, cx + 12, baseY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        if (opts.enableSparks !== false) {
            const count = width < 600 ? 12 : 24;
            for (let i = 0; i < count; i++) {
                const progress = (t * 0.4 + i / count) % 1;
                const x = cx + Math.sin(i * 2.1 + t * 2) * (18 + progress * 34);
                const y = baseY - 20 - progress * 160;
                ctx.save();
                ctx.globalAlpha = 1 - progress;
                ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
                ctx.beginPath();
                ctx.arc(x, y, 2.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};

function drawSugarcane(ctx, x, y, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(-4, -56, 8, 56);
    ctx.fillStyle = '#365314';
    for (let j = -44; j <= -12; j += 16) ctx.fillRect(-4, j, 8, 2);
    ctx.restore();
}

const PongalEvent = {
    id: 'pongal',
    name: 'Pongal',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        const cx = width / 2;
        const baseY = height - 76;
        if (opts.enableSugarcane !== false) {
            drawSugarcane(ctx, cx - 34, baseY, -0.18);
            drawSugarcane(ctx, cx + 34, baseY, 0.18);
        }
        if (opts.enablePot !== false) {
            ctx.save();
            ctx.fillStyle = '#b45309';
            ctx.beginPath();
            ctx.ellipse(cx, baseY - 12, 22, 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 20, baseY - 12);
            ctx.lineTo(cx + 20, baseY - 12);
            ctx.stroke();
            const foam = Math.sin(t * 2.5) * 2;
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath();
            ctx.arc(cx - 6, baseY - 30 + foam, 6, 0, Math.PI * 2);
            ctx.arc(cx + 4, baseY - 32 - foam, 7, 0, Math.PI * 2);
            ctx.arc(cx + 12, baseY - 28 + foam, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};


// Auto-register built-in events
registerEvent(IndependenceDayEvent);
registerEvent(HoliEvent);
registerEvent(DiwaliEvent);
registerEvent(ChristmasEvent);
registerEvent(HalloweenEvent);
registerEvent(NewYearsEveEvent);
registerEvent(LunarNewYearEvent);
registerEvent(EidAlFitrEvent);
registerEvent(ValentinesDayEvent);
registerEvent(EasterEvent);
registerEvent(CarnivalEvent);
registerEvent(MakarSankrantiEvent);
registerEvent(NavratriEvent);
registerEvent(DurgaPujaEvent);
registerEvent(DussehraEvent);
registerEvent(GaneshChaturthiEvent);
registerEvent(KrishnaJanmashtamiEvent);
registerEvent(OnamEvent);
registerEvent(LohriEvent);
registerEvent(PongalEvent);

let _activeInstance = null;

function start(eventName = 'independence-day', options = {}) {
    if (_activeInstance) {
        _activeInstance.stop();
    }
    let opts = options;
    if (typeof eventName === 'object') {
        opts = eventName;
        eventName = opts.event || 'independence-day';
    } else {
        opts.event = eventName;
    }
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
        _activeInstance = null;
    }
}


function toggle(eventName = 'independence-day', options = {}) {
    if (_activeInstance && _activeInstance.isRunning()) {
        stop();
    } else {
        start(eventName, options);
    }
}

function isRunning() {
    return _activeInstance ? _activeInstance.isRunning() : false;
}

function create(options = {}) {
    return new EventOverlayEngine(options);
}


const EventOverlay = {
    version: '1.1.0',
    start,
    stop,
    pause,
    resume,
    togglePause,
    isPaused,
    dismiss,
    toggle,
    isRunning,
    create,
    registerEvent,
    getRegisteredEvent,
    getRegisteredEventIds,
    IndependenceDayEvent,
    HoliEvent,
    DiwaliEvent,
    HalloweenEvent,
    NewYearsEveEvent,
    LunarNewYearEvent,
    EidAlFitrEvent,
    ValentinesDayEvent,
    EasterEvent,
    CarnivalEvent,
    MakarSankrantiEvent,
    NavratriEvent,
    DurgaPujaEvent,
    DussehraEvent,
    GaneshChaturthiEvent,
    KrishnaJanmashtamiEvent,
    OnamEvent,
    LohriEvent,
    PongalEvent,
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
                var eventName = _script.getAttribute('data-event') || 'independence-day';
                var opts = {};
                if (_script.getAttribute('data-z-index')) opts.zIndex = parseInt(_script.getAttribute('data-z-index'), 10);
                if (_script.getAttribute('data-opacity')) opts.opacity = parseFloat(_script.getAttribute('data-opacity'));
                if (_script.getAttribute('data-duration')) opts.duration = parseInt(_script.getAttribute('data-duration'), 10);
                EventOverlay.start(eventName, opts);
            };
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', _init);
            } else {
                _init();
            }
        }
    }

    return EventOverlay;
}));
