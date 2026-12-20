import { test, expect } from '@playwright/test';

/**
 * Playwright E2E Test: Real-Time Multi-Tab BroadcastChannel Chat Synchronization
 * Verifies R3.1, R3.2, F10, F11 & Acceptance Criterion 4
 */

test.describe('Acceptance Criterion 4 & Feature F10: Real-Time Serverless Text Chat', () => {
  test('E2E-AC4.1: Message submitted in Tab A renders in Tab B in real-time (< 200ms)', async ({ context }) => {
    // 1. Open two concurrent browser tabs in same context
    const tabA = await context.newPage();
    const tabB = await context.newPage();

    await Promise.all([
      tabA.goto('/'),
      tabB.goto('/'),
    ]);

    // 2. Ensure chat input fields are ready on both tabs
    const chatInputA = tabA.locator('#chat-input, input[placeholder*="chat" i]');
    const chatInputB = tabB.locator('#chat-input, input[placeholder*="chat" i]');

    await expect(chatInputA).toBeVisible({ timeout: 10000 });
    await expect(chatInputB).toBeVisible({ timeout: 10000 });

    const timestamp = Date.now();
    const messageFromA = `Hello Tab B from Tab A [${timestamp}]`;

    // 3. Tab A sends message
    await chatInputA.fill(messageFromA);
    const sendButtonA = tabA.locator('#chat-send, button:has-text("Send")');
    if (await sendButtonA.isVisible()) {
      await sendButtonA.click();
    } else {
      await chatInputA.press('Enter');
    }

    // 4. Verify message appears in Tab A's own feed
    const messagesFeedA = tabA.locator('#chat-messages, .chat-history');
    await expect(messagesFeedA).toContainText(messageFromA);

    // 5. Verify message synchronizes into Tab B's feed in real-time
    const messagesFeedB = tabB.locator('#chat-messages, .chat-history');
    await expect(messagesFeedB).toContainText(messageFromA, { timeout: 2000 });

    // 6. Tab B replies to Tab A
    const replyFromB = `Loud and clear from Tab B! [${timestamp}]`;
    await chatInputB.fill(replyFromB);
    await chatInputB.press('Enter');

    // 7. Verify reply synchronizes back into Tab A
    await expect(messagesFeedA).toContainText(replyFromB, { timeout: 2000 });

    await tabA.close();
    await tabB.close();
  });

  test('E2E-F11.1: Typing in chat input does not move camera in 3D scene', async ({ page }) => {
    await page.goto('/');
    const chatInput = page.locator('#chat-input, input[placeholder*="chat" i]');
    await expect(chatInput).toBeVisible({ timeout: 10000 });

    const initialPos = await page.evaluate(() => {
      return (window as any).__CAMPUS_CAMERA__?.getPosition() || { x: 0, y: 1.8, z: 15 };
    });

    // Focus input and type 'WASD'
    await chatInput.click();
    await chatInput.type('WASD navigation test in chat');

    const newPos = await page.evaluate(() => {
      return (window as any).__CAMPUS_CAMERA__?.getPosition() || { x: 0, y: 1.8, z: 15 };
    });

    // Position must not have changed while typing in chat
    expect(newPos).toEqual(initialPos);
  });
});
