import { describe, expect, it } from 'vitest';
import { readImageDimensions } from '../src/main/database/image-dimensions';

function write16(buffer: Buffer, offset: number, value: number, littleEndian: boolean): void {
  if (littleEndian) buffer.writeUInt16LE(value, offset);
  else buffer.writeUInt16BE(value, offset);
}

function write32(buffer: Buffer, offset: number, value: number, littleEndian: boolean): void {
  if (littleEndian) buffer.writeUInt32LE(value, offset);
  else buffer.writeUInt32BE(value, offset);
}

function classicTiff(width: number, height: number, littleEndian: boolean): Buffer {
  const buffer = Buffer.alloc(8 + 2 + 2 * 12 + 4);
  buffer.write(littleEndian ? 'II' : 'MM', 0, 2, 'ascii');
  write16(buffer, 2, 42, littleEndian);
  write32(buffer, 4, 8, littleEndian);
  write16(buffer, 8, 2, littleEndian);
  for (const [index, tag, value] of [[0, 256, width], [1, 257, height]] as const) {
    const entry = 10 + index * 12;
    write16(buffer, entry, tag, littleEndian);
    write16(buffer, entry + 2, 4, littleEndian); // LONG
    write32(buffer, entry + 4, 1, littleEndian);
    write32(buffer, entry + 8, value, littleEndian);
  }
  return buffer;
}

function bigTiff(width: number, height: number, littleEndian: boolean): Buffer {
  const buffer = Buffer.alloc(16 + 8 + 2 * 20 + 8);
  buffer.write(littleEndian ? 'II' : 'MM', 0, 2, 'ascii');
  write16(buffer, 2, 43, littleEndian);
  write16(buffer, 4, 8, littleEndian);
  write16(buffer, 6, 0, littleEndian);
  if (littleEndian) buffer.writeBigUInt64LE(16n, 8);
  else buffer.writeBigUInt64BE(16n, 8);
  if (littleEndian) buffer.writeBigUInt64LE(2n, 16);
  else buffer.writeBigUInt64BE(2n, 16);
  for (const [index, tag, value] of [[0, 256, width], [1, 257, height]] as const) {
    const entry = 24 + index * 20;
    write16(buffer, entry, tag, littleEndian);
    write16(buffer, entry + 2, 16, littleEndian); // LONG8
    if (littleEndian) {
      buffer.writeBigUInt64LE(1n, entry + 4);
      buffer.writeBigUInt64LE(BigInt(value), entry + 12);
    } else {
      buffer.writeBigUInt64BE(1n, entry + 4);
      buffer.writeBigUInt64BE(BigInt(value), entry + 12);
    }
  }
  return buffer;
}

function bmp(width: number, signedHeight: number): Buffer {
  const buffer = Buffer.alloc(54);
  buffer.write('BM', 0, 2, 'ascii');
  buffer.writeUInt32LE(buffer.length, 2);
  buffer.writeUInt32LE(54, 10);
  buffer.writeUInt32LE(40, 14);
  buffer.writeInt32LE(width, 18);
  buffer.writeInt32LE(signedHeight, 22);
  buffer.writeUInt16LE(1, 26);
  buffer.writeUInt16LE(24, 28);
  return buffer;
}


function isoBox(type: string, payload: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(payload.length + header.length, 0);
  header.write(type, 4, 4, 'ascii');
  return Buffer.concat([header, payload]);
}

function heifImage(width: number, height: number, thumbnailWidth: number, thumbnailHeight: number, brand = 'mif1'): Buffer {
  const fullBox = (type: string, payload: Buffer) =>
    isoBox(type, Buffer.concat([Buffer.alloc(4), payload]));
  const primaryItem = fullBox('pitm', Buffer.from([0, 1]));
  const spatialExtent = (w: number, h: number) => {
    const payload = Buffer.alloc(12);
    payload.writeUInt32BE(w, 4);
    payload.writeUInt32BE(h, 8);
    return fullBox('ispe', payload);
  };
  const ipco = isoBox('ipco', Buffer.concat([
    spatialExtent(thumbnailWidth, thumbnailHeight),
    spatialExtent(width, height)
  ]));
  const ipmaPayload = Buffer.alloc(12);
  ipmaPayload.writeUInt32BE(2, 0); // entry count follows the FullBox version/flags
  ipmaPayload.writeUInt16BE(1, 4);
  ipmaPayload[6] = 1;
  ipmaPayload[7] = 2; // primary item uses property #2, not thumbnail property #1
  ipmaPayload.writeUInt16BE(2, 8);
  ipmaPayload[10] = 1;
  ipmaPayload[11] = 1;
  const ipma = fullBox('ipma', ipmaPayload);
  const iprp = isoBox('iprp', Buffer.concat([ipco, ipma]));
  const meta = fullBox('meta', Buffer.concat([primaryItem, iprp]));
  const ftypPayload = Buffer.concat([
    Buffer.from(brand, 'ascii'),
    Buffer.alloc(4),
    Buffer.from(brand === 'avif' ? 'avif' : 'mif1', 'ascii')
  ]);
  return Buffer.concat([isoBox('ftyp', ftypPayload), meta]);
}

describe('bounded image dimension header reader', () => {
  it('reads PNG dimensions', () => {
    const data = Buffer.alloc(24);
    Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]).copy(data);
    data.writeUInt32BE(1920, 16);
    data.writeUInt32BE(1080, 20);
    expect(readImageDimensions(data)).toEqual({ width: 1920, height: 1080 });
  });

  it('reads GIF dimensions', () => {
    const data = Buffer.from('GIF89a', 'ascii');
    const header = Buffer.alloc(4);
    header.writeUInt16LE(640, 0);
    header.writeUInt16LE(480, 2);
    expect(readImageDimensions(Buffer.concat([data, header]))).toEqual({ width: 640, height: 480 });
  });

  it('reads JPEG dimensions from a SOF marker', () => {
    const data = Buffer.from([0xff,0xd8,0xff,0xc0,0x00,0x07,0x08,0x02,0x1c,0x03,0x20]);
    expect(readImageDimensions(data)).toEqual({ width: 800, height: 540 });
  });

  it('reads Windows BMP dimensions, including top-down bitmaps', () => {
    expect(readImageDimensions(bmp(1280, 720))).toEqual({ width: 1280, height: 720 });
    expect(readImageDimensions(bmp(640, -480))).toEqual({ width: 640, height: 480 });
  });

  it('reads classic TIFF dimensions in little- and big-endian byte order', () => {
    expect(readImageDimensions(classicTiff(4032, 3024, true))).toEqual({ width: 4032, height: 3024 });
    expect(readImageDimensions(classicTiff(3000, 2000, false))).toEqual({ width: 3000, height: 2000 });
  });

  it('reads BigTIFF LONG8 dimensions in little- and big-endian byte order', () => {
    expect(readImageDimensions(bigTiff(12000, 9000, true))).toEqual({ width: 12000, height: 9000 });
    expect(readImageDimensions(bigTiff(10000, 7500, false))).toEqual({ width: 10000, height: 7500 });
  });

  it('reads HEIF/HEIC/AVIF dimensions from the primary item, not its thumbnail', () => {
    expect(readImageDimensions(heifImage(4032, 3024, 160, 120, 'mif1')))
      .toEqual({ width: 4032, height: 3024 });
    expect(readImageDimensions(heifImage(1920, 1080, 320, 180, 'avif')))
      .toEqual({ width: 1920, height: 1080 });
  });

  it('rejects HEIF files with no primary-item spatial extent association', () => {
    const data = heifImage(4032, 3024, 160, 120);
    const ipmaTypeOffset = data.indexOf('ipma');
    expect(ipmaTypeOffset).toBeGreaterThan(0);
    data[ipmaTypeOffset + 15] = 9;
    expect(readImageDimensions(data)).toBeNull();
    expect(readImageDimensions(Buffer.from('ftypheic without boxes'))).toBeNull();
  });

  it('rejects malformed TIFF/BMP headers and unreasonable dimensions', () => {
    expect(readImageDimensions(Buffer.from('II*\\0'))).toBeNull();
    const badOffset = Buffer.alloc(12);
    badOffset.write('II', 0, 2, 'ascii');
    badOffset.writeUInt16LE(42, 2);
    badOffset.writeUInt32LE(0xfffffff0, 4);
    expect(readImageDimensions(badOffset)).toBeNull();
    expect(readImageDimensions(classicTiff(0, 100, true))).toBeNull();
    expect(readImageDimensions(classicTiff(1_000_001, 100, true))).toBeNull();
    expect(readImageDimensions(bmp(640, 480).subarray(0, 40))).toBeNull();
  });

  it('returns null for unsupported or incomplete data', () => {
    expect(readImageDimensions(Buffer.from('not an image'))).toBeNull();
    expect(readImageDimensions(Buffer.from([0xff,0xd8,0xff]))).toBeNull();
  });
});
