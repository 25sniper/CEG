import { test, expect } from '@playwright/test';

/**
 * Playwright E2E Test: 4G Network & 4x CPU Throttled Load Time Benchmark
 * Verifies Acceptance Criterion 1 (< 10 seconds load time on 4G / 4GB laptop)
 * Authoritative source: ORIGINAL_REQUEST.md:26
 */

test.describe('Acceptance Criterion 1: Mobile 4G / Budget Laptop Initial Load Time', () => {
  test('E2E-AC1.1: Prototype loads completely in under 10 seconds under 4G network and 4x CPU slowdown', async ({ page, context }) => {
    // 1. Establish CDP session for low-end hardware emulation
    const cdp = await context.newCDPSession(page);

    // Regular 4G: 4 Mbps download, 1.5 Mbps upload, 50ms latency
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 50,
      downloadThroughput: (4 * 1024 * 1024) / 8, // 4.0 Mbps
      uploadThroughput: (1.5 * 1024 * 1024) / 8, // 1.5 Mbps
    });

    // 4x CPU slowdown (simulates budget laptop with 4 GB RAM)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    const navStart = Date.now();
    await page.goto('/');

    // 2. Wait for first rendered 3D frames and active scene canvas
    await page.waitForFunction(() => {
      const perf = (window as any).__CAMPUS_PERF__;
      const dbg = (window as any).__CAMPUS_DEBUG__;
      const canvas = document.querySelector('canvas');
      return !!canvas && (perf !== undefined || dbg !== undefined);
    }, { timeout: 15000 });

    const totalLoadDurationMs = Date.now() - navStart;
    console.log(`[PERF E2E] Throttled 4G / 4x CPU Total Load Duration: ${totalLoadDurationMs}ms`);

    // Strict acceptance threshold: < 10,000ms
    expect(totalLoadDurationMs).toBeLessThan(10000);
  });
});
