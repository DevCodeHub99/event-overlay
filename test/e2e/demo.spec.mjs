import { test, expect } from '@playwright/test';

test.describe('Event Overlay Demo E2E', () => {
    test('defaults to None with no active overlay canvas and renders clean desktop layout', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (err) => errors.push(err.message));

        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/index.html');

        await expect(page.locator('.event-btn[aria-pressed="true"]')).toHaveCount(0);
        await expect(page.locator('canvas')).toHaveCount(0);

        const layout = await page.evaluate(() => {
            const buttons = [...document.querySelectorAll('.event-btn')];
            const clipped = buttons
                .filter((btn) => {
                    const r = btn.getBoundingClientRect();
                    return r.left < -1 || r.right > window.innerWidth + 1;
                })
                .map((btn) => btn.getAttribute('data-event'));
            return {
                count: buttons.length,
                clipped,
                overflow: document.documentElement.scrollWidth > window.innerWidth + 1
            };
        });
        expect(layout.count).toBe(20);
        expect(layout.overflow).toBe(false);
        expect(layout.clipped).toEqual([]);
        expect(errors).toEqual([]);
    });

    test('switches festivals without duplicating canvas elements', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/index.html');

        const events = [
            'christmas', 'halloween', 'new-years-eve', 'lunar-new-year',
            'eid-al-fitr', 'valentines-day', 'easter', 'carnival',
            'makar-sankranti', 'navratri', 'durga-puja', 'dussehra',
            'ganesh-chaturthi', 'krishna-janmashtami', 'onam', 'lohri',
            'pongal', 'diwali', 'holi', 'independence-day'
        ];
        for (const id of events) {
            await page.locator(`.event-btn[data-event="${id}"]`).click();
            await expect(page.locator(`.event-btn[data-event="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
            await expect(page.locator('canvas')).toHaveCount(1);
        }
    });

    test('pause/resume toggle updates button state and preserves canvas', async ({ page }) => {
        await page.goto('/index.html');
        await page.locator('.event-btn[data-event="christmas"]').click();
        await expect(page.locator('canvas')).toHaveCount(1);

        const toggle = page.locator('#btnToggle');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    });

    test('supports keyboard arrow navigation across code snippet tabs', async ({ page }) => {
        await page.goto('/index.html');
        await page.locator('.event-btn[data-event="diwali"]').click();

        const reactTab = page.locator('#tab-react');
        const esmTab = page.locator('#tab-esm');
        await reactTab.focus();
        await page.keyboard.press('ArrowRight');
        await expect(esmTab).toBeFocused();
        await expect(esmTab).toHaveAttribute('aria-selected', 'true');
        await expect(page.locator('#codeSnippet')).toContainText('@event-overlay/diwali');
    });

    test('renders cleanly on mobile viewport without horizontal overflow', async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto('/index.html');
        await page.locator('.event-btn[data-event="christmas"]').click();

        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(overflow).toBe(false);
    });

    test('respects reduced-motion preference without crashing', async ({ browser }) => {
        const context = await browser.newContext({ reducedMotion: 'reduce' });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (err) => errors.push(err.message));

        await page.goto('/index.html');
        await page.locator('.event-btn[data-event="christmas"]').click();
        await expect(page.locator('canvas')).toHaveCount(1);
        expect(errors).toEqual([]);
        await context.close();
    });

    test('halloween supports query param, toggles, mobile viewport, and reduced motion', async ({ browser }) => {
        const context = await browser.newContext({ reducedMotion: 'reduce' });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (err) => errors.push(err.message));

        await page.setViewportSize({ width: 375, height: 700 });
        await page.goto('/index.html?event=halloween');
        await expect(page.locator('.event-btn[data-event="halloween"]')).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('canvas')).toHaveCount(1);
        await expect(page.locator('#codeSnippet')).toContainText('@event-overlay/halloween');

        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(overflow).toBe(false);
        expect(errors).toEqual([]);
        await context.close();
    });

    test('ignores invalid/XSS event deep-link safely and sets canonical SEO metadata', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (err) => errors.push(err.message));

        await page.goto('/index.html?event=%3Cimg%20src=x%20onerror=alert(1)%3E');
        await expect(page.locator('.event-btn[aria-pressed="true"]')).toHaveCount(0);
        await expect(page.locator('canvas')).toHaveCount(0);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://devcodehub99.github.io/event-overlay/');
        await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
        expect(errors).toEqual([]);
    });
});
