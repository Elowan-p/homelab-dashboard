import { parseSize } from './property-string.js';

describe('parseSize', () => {
  it('convertit les unités binaires de Proxmox', () => {
    expect(parseSize('8G')).toBe(8 * 1024 ** 3);
    expect(parseSize('512M')).toBe(512 * 1024 ** 2);
    expect(parseSize('1.5T')).toBe(1.5 * 1024 ** 4);
    expect(parseSize('4096')).toBe(4096);
    expect(parseSize('beaucoup')).toBeNull();
  });
});
