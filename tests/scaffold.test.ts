import { describe, expect, it } from 'vitest';
import { APP_TITLE } from '../src/main';

describe('scaffold', () => {
  it('exposes the app title', () => {
    expect(APP_TITLE).toBe('2026 人设鉴定所');
  });
});
