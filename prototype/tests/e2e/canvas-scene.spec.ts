import { test, expect } from '@playwright/test';

/**
 * Playwright E2E Test: 3D Canvas Mount & WebGL Initialization
 * Verifies R1.1 & Feature F1, F2
 */

test.describe('Feature F1 & F2: Canvas Mounting & 3D Scene Initialization', () => {
  test('E2E-F1.1: Prototype loads index.html and attaches WebGL canvas to DOM', async ({ page }) => {
    await page.goto('/');

    // 1. Verify canvas presence in DOM
    const canvas = page.locator('canvas#campus-canvas, canvas');
    await expect(canvas).toBeVisible({ timeout: 10000 });

    // 2. Verify WebGL context initialization
    const isContextValid = await page.evaluate(() => {
      const el = document.querySelector('canvas') as HTMLCanvasElement;
      if (!el) return false;
      const gl = el.getContext('webgl2') || el.getContext('webgl');
      return !!gl && !gl.isContextLost();
    });
    expect(isContextValid).toBe(true);

    // 3. Verify debug bridge or global scene readiness
    await page.waitForFunction(() => {
      return (
        (window as any).__CAMPUS_DEBUG__?.isInitialized ||
        (window as any).__CAMPUS_PERF__ !== undefined
      );
    }, { timeout: 10000 });
  });

  test('E2E-F2.1: Canvas scales and maintains aspect ratio on viewport resize', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('canvas');

    // Resize viewport to 1280x720
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(200);

    let canvasBox = await page.locator('canvas').boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(canvasBox!.width).toBe(1280);
    expect(canvasBox!.height).toBe(720);

    // Resize viewport to 800x600
    await page.setViewportSize({ width: 800, height: 600 });
    await page.waitForTimeout(200);

    canvasBox = await page.locator('canvas').boundingBox();
    expect(canvasBox!.width).toBe(800);
    expect(canvasBox!.height).toBe(600);
  });
});
