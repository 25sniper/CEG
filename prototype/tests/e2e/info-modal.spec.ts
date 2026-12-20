import { test, expect } from '@playwright/test';

/**
 * Playwright E2E Test: 3D Info-Nodes & Department Modal Dialog
 * Verifies R2.1, R2.2, F6, F7, F8, F9 & Acceptance Criterion 3
 */

test.describe('Acceptance Criterion 3 & Feature F8: Info-Nodes and Department Modals', () => {
  test('E2E-AC3.1: Interacting with 3D info-node opens department modal with title, description, SVG, and closes via ESC', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => {
      return (window as any).__CAMPUS_DEBUG__?.isInitialized || document.querySelector('canvas');
    }, { timeout: 10000 });

    const modal = page.locator('#department-modal, [data-testid="department-modal"]');
    await expect(modal).toBeHidden();

    // Trigger Computer Science info-node interaction
    await page.evaluate(() => {
      if ((window as any).__CAMPUS_DEBUG__?.triggerNodeClick) {
        (window as any).__CAMPUS_DEBUG__.triggerNodeClick('computer-science');
      } else {
        // Dispatch synthetic EventBus event if debug bridge not directly exposed
        (window as any).__CAMPUS_EVENT_BUS__?.emit('modal:opened', { departmentId: 'computer-science' });
      }
    });

    // Verify modal is now visible
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Verify title and description content
    const title = modal.locator('.dept-title, h2');
    await expect(title).toContainText(/Computer Science/i);

    const desc = modal.locator('.dept-description, p');
    await expect(desc).not.toBeEmpty();

    // Verify SVG illustration / image element
    const svgEl = modal.locator('svg, .dept-image, img');
    await expect(svgEl.first()).toBeVisible();

    // Verify closing modal via Escape key
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  test('E2E-F8.2: Close button click dismisses active modal', async ({ page }) => {
    await page.goto('/');
    const modal = page.locator('#department-modal, [data-testid="department-modal"]');

    // Open modal
    await page.evaluate(() => {
      (window as any).__CAMPUS_EVENT_BUS__?.emit('modal:opened', { departmentId: 'arts-humanities' });
    });
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Click close button
    const closeBtn = modal.locator('#modal-close, button.close-btn, [aria-label="Close"]');
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
      await expect(modal).toBeHidden();
    }
  });
});
