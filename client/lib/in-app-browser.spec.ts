import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { googleNotHere, inAppBrowser } from './in-app-browser';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';

describe('browsers inside other apps', () => {
  it('knows them by name', () => {
    expect(inAppBrowser(`${IPHONE} Mobile/22B83 musical_ly_36.5.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/es Region/ES BytedanceWebview/d8a21c6`)).toBe('TikTok');
    expect(inAppBrowser(`${IPHONE} Mobile/22B83 Instagram 350.0.0`)).toBe('Instagram');
    expect(inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36')).toBe('app');
  });
  it('leaves normal browsers alone', () => {
    expect(inAppBrowser(`${IPHONE} Version/18.1 Mobile/15E148 Safari/604.1`)).toBeNull();
    expect(inAppBrowser('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')).toBeNull();
    expect(inAppBrowser('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36')).toBeNull();
  });
  it('says what does work', () => {
    expect(googleNotHere('TikTok', true)).toContain('Usa tu correo');
  });
  it('the waiting room knows the same apps', () => {
    const room = readFileSync('public/espera/espera.js', 'utf8');
    for (const mark of ['musical_ly', 'BytedanceWebview', 'Instagram', 'FBAN', 'Barcelona', 'Snapchat', 'LinkedInApp', '; wv\\)']) expect(room, mark).toContain(mark);
  });
});
