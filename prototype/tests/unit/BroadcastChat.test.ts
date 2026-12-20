import { describe, it, expect, beforeEach } from 'vitest';
import { MockBroadcastChannel, resetMockBroadcastChannels, StorageFallbackSimulator } from '../mocks/mockBroadcastChannel';

/**
 * Serverless Real-Time Text Chat & BroadcastChannel Sync Unit Tests
 * Covers F10 (Real-Time Serverless Text Chat) & F11 (Interactive Chat UI Widget)
 * Authoritative source: ORIGINAL_REQUEST.md:22-23, 29 & PROJECT.md § Feature Inventory F10, F11
 */

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  color: string;
}

export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function validateChatMessage(text: string, maxLength = 500): { valid: boolean; error?: string; sanitizedText?: string } {
  if (!text || typeof text !== 'string') {
    return { valid: false, error: 'Message cannot be empty.' };
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Message cannot consist solely of whitespace.' };
  }
  if (trimmed.length > maxLength) {
    return { valid: false, error: `Message exceeds maximum length of ${maxLength} characters.` };
  }
  return { valid: true, sanitizedText: escapeHtml(trimmed) };
}

export class ChatServiceMock {
  public channel: MockBroadcastChannel;
  public messages: ChatMessage[] = [];
  public currentUserId: string;
  public currentUserName: string;
  public userColor: string;
  private seenMessageIds: Set<string> = new Set();
  private maxHistory: number;

  constructor(
    channelName = 'campus-digital-twin-chat-v1',
    userId = 'user-' + Math.random().toString(36).substring(2, 9),
    userName = 'Visitor',
    maxHistory = 100
  ) {
    this.channel = new MockBroadcastChannel(channelName);
    this.currentUserId = userId;
    this.currentUserName = userName;
    this.userColor = '#3b82f6';
    this.maxHistory = maxHistory;

    this.channel.addEventListener('message', (event: MessageEvent) => {
      this.handleIncomingMessage(event.data);
    });
  }

  sendMessage(rawText: string): ChatMessage | null {
    const validation = validateChatMessage(rawText);
    if (!validation.valid || !validation.sanitizedText) {
      return null;
    }

    const message: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      senderId: this.currentUserId,
      senderName: this.currentUserName,
      text: validation.sanitizedText,
      timestamp: Date.now(),
      color: this.userColor,
    };

    this.recordMessage(message);
    this.channel.postMessage(message);
    return message;
  }

  handleIncomingMessage(data: any): boolean {
    if (!data || typeof data !== 'object' || !data.id || !data.text || !data.senderId) {
      return false; // Malformed payload
    }
    if (this.seenMessageIds.has(data.id)) {
      return false; // Duplicate
    }
    this.recordMessage(data as ChatMessage);
    return true;
  }

  private recordMessage(msg: ChatMessage): void {
    this.seenMessageIds.add(msg.id);
    this.messages.push(msg);
    if (this.messages.length > this.maxHistory) {
      const removed = this.messages.shift();
      if (removed) this.seenMessageIds.delete(removed.id);
    }
  }

  destroy(): void {
    this.channel.close();
  }
}

describe('BroadcastChat & Real-Time Sync', () => {
  beforeEach(() => {
    resetMockBroadcastChannels();
  });

  // Tier 1: Feature Coverage (F10, F11)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F10.1: Chat validation approves valid user message string', () => {
      const res = validateChatMessage('Hello campus explorer!');
      expect(res.valid).toBe(true);
      expect(res.sanitizedText).toBe('Hello campus explorer!');
      expect(res.error).toBeUndefined();
    });

    it('T1.F10.2: Sending message constructs full schema payload with id, sender, timestamp', () => {
      const service = new ChatServiceMock('campus-chat', 'alice-1', 'Alice');
      const msg = service.sendMessage('Meet me at Centennial Plaza fountain');

      expect(msg).not.toBeNull();
      expect(msg!.id).toMatch(/^msg-\d+-[a-z0-9]+$/);
      expect(msg!.senderId).toBe('alice-1');
      expect(msg!.senderName).toBe('Alice');
      expect(msg!.text).toBe('Meet me at Centennial Plaza fountain');
      expect(msg!.timestamp).toBeGreaterThan(0);
      expect(service.messages).toHaveLength(1);

      service.destroy();
    });

    it('T1.F10.3: Cross-client synchronization: Message sent by Alice is received by Bob', async () => {
      const alice = new ChatServiceMock('campus-chat', 'user-alice', 'Alice');
      const bob = new ChatServiceMock('campus-chat', 'user-bob', 'Bob');

      alice.sendMessage('Hi Bob, did you find the CS hall?');

      // Wait for microtask queue dispatch
      await new Promise(r => setTimeout(r, 10));

      expect(bob.messages).toHaveLength(1);
      expect(bob.messages[0].text).toBe('Hi Bob, did you find the CS hall?');
      expect(bob.messages[0].senderName).toBe('Alice');

      alice.destroy();
      bob.destroy();
    });

    it('T1.F10.4: Bidirectional communication between three concurrent peers', async () => {
      const client1 = new ChatServiceMock('campus-chat', 'u1', 'User 1');
      const client2 = new ChatServiceMock('campus-chat', 'u2', 'User 2');
      const client3 = new ChatServiceMock('campus-chat', 'u3', 'User 3');

      client1.sendMessage('Msg from 1');
      await new Promise(r => setTimeout(r, 10));

      client2.sendMessage('Msg from 2');
      await new Promise(r => setTimeout(r, 10));

      client3.sendMessage('Msg from 3');
      await new Promise(r => setTimeout(r, 10));

      // Each client should have all 3 messages in their feed
      expect(client1.messages).toHaveLength(3);
      expect(client2.messages).toHaveLength(3);
      expect(client3.messages).toHaveLength(3);

      client1.destroy();
      client2.destroy();
      client3.destroy();
    });

    it('T1.F11.1: HTML input is properly escaped against XSS attack vectors', () => {
      const attackVector = '<script>alert("XSS")</script><img src="x" onerror="stealCookie()"/>';
      const res = validateChatMessage(attackVector);

      expect(res.valid).toBe(true);
      expect(res.sanitizedText).not.toContain('<script>');
      expect(res.sanitizedText).toContain('&lt;script&gt;');
      expect(res.sanitizedText).toContain('&lt;img src=&quot;x&quot;');
    });
  });

  // Tier 2: Boundary & Corner Cases (F10, F11)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F10.b1: Empty or whitespace-only messages are rejected with error', () => {
      expect(validateChatMessage('').valid).toBe(false);
      expect(validateChatMessage('   ').valid).toBe(false);
      expect(validateChatMessage('\n\t  \n').valid).toBe(false);

      const service = new ChatServiceMock();
      const res = service.sendMessage('   ');
      expect(res).toBeNull();
      expect(service.messages).toHaveLength(0);
      service.destroy();
    });

    it('T2.F10.b2: Messages exceeding 500 characters are rejected', () => {
      const longText = 'A'.repeat(501);
      const res = validateChatMessage(longText, 500);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('exceeds maximum length');
    });

    it('T2.F10.b3: Message exactly at 500 characters boundary is accepted', () => {
      const maxText = 'B'.repeat(500);
      const res = validateChatMessage(maxText, 500);
      expect(res.valid).toBe(true);
      expect(res.sanitizedText?.length).toBe(500);
    });

    it('T2.F10.b4: Duplicate message IDs are deduplicated to prevent replay loops', () => {
      const service = new ChatServiceMock();
      const duplicateMsg: ChatMessage = {
        id: 'fixed-msg-id-123',
        senderId: 'remote-user',
        senderName: 'Remote',
        text: 'Hello again',
        timestamp: Date.now(),
        color: '#10b981',
      };

      const firstAccept = service.handleIncomingMessage(duplicateMsg);
      expect(firstAccept).toBe(true);
      expect(service.messages).toHaveLength(1);

      // Replay same message
      const secondAccept = service.handleIncomingMessage(duplicateMsg);
      expect(secondAccept).toBe(false);
      expect(service.messages).toHaveLength(1); // Length did not increase

      service.destroy();
    });

    it('T2.F10.b5: Malformed payload objects are safely ignored without throwing exceptions', () => {
      const service = new ChatServiceMock();
      expect(service.handleIncomingMessage(null)).toBe(false);
      expect(service.handleIncomingMessage(undefined)).toBe(false);
      expect(service.handleIncomingMessage('a string')).toBe(false);
      expect(service.handleIncomingMessage({ missing: 'fields' })).toBe(false);
      expect(service.messages).toHaveLength(0);
      service.destroy();
    });

    it('T2.F10.b6: Message history buffer is capped at maxHistory limit', () => {
      const service = new ChatServiceMock('campus-chat', 'u1', 'User', 5); // cap at 5
      for (let i = 0; i < 10; i++) {
        service.sendMessage(`Message #${i}`);
      }
      expect(service.messages).toHaveLength(5);
      expect(service.messages[0].text).toBe('Message #5');
      expect(service.messages[4].text).toBe('Message #9');
      service.destroy();
    });

    it('T2.F10.b7: StorageEvent fallback synchronizes messages across tabs without BroadcastChannel', () => {
      const storage = new StorageFallbackSimulator();
      const receivedMessages: string[] = [];

      // Subscriber in Tab B listening to localStorage changes
      storage.subscribe((evt) => {
        if (evt.key === 'campus_chat_sync' && evt.newValue) {
          const parsed = JSON.parse(evt.newValue);
          receivedMessages.push(parsed.text);
        }
      });

      // Tab A writes to storage
      storage.setItem('campus_chat_sync', JSON.stringify({
        id: 'sync-1',
        text: 'Fallback sync working!',
        sender: 'TabA',
      }));

      expect(receivedMessages).toHaveLength(1);
      expect(receivedMessages[0]).toBe('Fallback sync working!');
    });
  });
});
