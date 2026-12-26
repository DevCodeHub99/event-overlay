# Halloween

Flying bats and stationary pumpkins. Reduced motion keeps both still.
Set enableBats or enablePumpkins to false to hide either effect.

~~~js
import { start, stop } from '@event-overlay/halloween';
start({ duration: 8000 });
// Call stop() when leaving the page.
~~~

~~~jsx
import { HalloweenOverlay } from '@event-overlay/halloween/react';
export default function Scene() {
    return <HalloweenOverlay enableBats={false} />;
}
~~~

For core, import HalloweenEvent from @event-overlay/halloween and call
registerEvent(HalloweenEvent) before start('halloween') using @event-overlay/core.
For a browser script, load dist/index.umd.js and call HalloweenOverlay.start().
