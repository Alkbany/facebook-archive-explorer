import { describe, expect, it } from 'vitest';
import { conversationTitle } from '../src/renderer/src/screens/shared';

describe('conversationTitle', () => {
  it('uses the fallback when participants are missing or blank', () => {
    expect(conversationTitle([], 'Conversation')).toBe('Conversation');
    expect(conversationTitle([' ', '\t'], 'Unknown conversation')).toBe('Unknown conversation');
  });

  it('trims names and displays up to three participants in full', () => {
    expect(conversationTitle([' Alice ', 'Bob', ' Carol '], 'Conversation')).toBe('Alice, Bob, Carol');
  });

  it('shortens larger group titles while retaining the remaining participant count', () => {
    expect(conversationTitle(['Alice', 'Bob', 'Carol', 'Dave', 'Eve'], 'Conversation')).toBe('Alice, Bob, Carol +2 more');
  });
});
