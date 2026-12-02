/** Reads image dimensions from bounded headers without decoding pixel data. */
export interface ImageDimensions { width: number; height: number }

type TiffByteOrder = 'little' | 'big';

function dimensions(width: number, height: number): ImageDimensions | null {
  // Reject malformed or absurd metadata before it reaches the UI.
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 1_000_000 ||
    height > 1_000_000
  ) return null;
  return { width, height };
}

function u24le(buffer: Buffer, offset: number): number {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
}

function readTiffScalar(
  buffer: Buffer,
  offset: number,
  type: number,
  byteOrder: TiffByteOrder
): number | null {
  const littleEndian = byteOrder === 'little';
  if (type === 3) {
    if (offset + 2 > buffer.length) return null;
    return littleEndian ? buffer.readUInt16LE(offset) : buffer.readUInt16BE(offset);
  }
  if (type === 4) {
    if (offset + 4 > buffer.length) return null;
    return littleEndian ? buffer.readUInt32LE(offset) : buffer.readUInt32BE(offset);
  }
  if (type === 16) {
    if (offset + 8 > buffer.length) return null;
    const value = littleEndian ? buffer.readBigUInt64LE(offset) : buffer.readBigUInt64BE(offset);
    return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null;
  }
  return null;
}

function readClassicTiffDimensions(buffer: Buffer, byteOrder: TiffByteOrder): ImageDimensions | null {
  if (buffer.length < 8) return null;
  const littleEndian = byteOrder === 'little';
  const ifdOffset = littleEndian ? buffer.readUInt32LE(4) : buffer.readUInt32BE(4);
  if (ifdOffset < 8 || ifdOffset + 2 > buffer.length) return null;

  const entryCount = littleEndian
    ? buffer.readUInt16LE(ifdOffset)
    : buffer.readUInt16BE(ifdOffset);
  const entriesStart = ifdOffset + 2;
  const entriesEnd = entriesStart + entryCount * 12;
  if (!Number.isSafeInteger(entriesEnd) || entriesEnd > buffer.length) return null;

  let width: number | null = null;
  let height: number | null = null;
  for (let index = 0; index < entryCount; index += 1) {
    const entryOffset = entriesStart + index * 12;
    const tag = littleEndian
      ? buffer.readUInt16LE(entryOffset)
      : buffer.readUInt16BE(entryOffset);
    if (tag !== 256 && tag !== 257) continue;

    const type = littleEndian
      ? buffer.readUInt16LE(entryOffset + 2)
      : buffer.readUInt16BE(entryOffset + 2);
    const count = littleEndian
      ? buffer.readUInt32LE(entryOffset + 4)
      : buffer.readUInt32BE(entryOffset + 4);
    // The common single-value inline forms are enough for pixel dimensions.
    // Offset-based/multi-value fields are deliberately not dereferenced.
    if (count !== 1) continue;
    const value = readTiffScalar(buffer, entryOffset + 8, type, byteOrder);
    if (value === null) continue;
    if (tag === 256) width = value;
    else height = value;
  }

  return width !== null && height !== null ? dimensions(width, height) : null;
}

function readBigTiffDimensions(buffer: Buffer, byteOrder: TiffByteOrder): ImageDimensions | null {
  if (buffer.length < 16) return null;
  const littleEndian = byteOrder === 'little';
  const offsetSize = littleEndian ? buffer.readUInt16LE(4) : buffer.readUInt16BE(4);
  const reserved = littleEndian ? buffer.readUInt16LE(6) : buffer.readUInt16BE(6);
  if (offsetSize !== 8 || reserved !== 0) return null;

  const firstIfd = littleEndian ? buffer.readBigUInt64LE(8) : buffer.readBigUInt64BE(8);
  if (firstIfd > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  const ifdOffset = Number(firstIfd);
  if (ifdOffset < 16 || ifdOffset + 8 > buffer.length) return null;

  const entryCountBig = littleEndian
    ? buffer.readBigUInt64LE(ifdOffset)
    : buffer.readBigUInt64BE(ifdOffset);
  if (entryCountBig > BigInt(Math.floor((buffer.length - ifdOffset - 8) / 20))) return null;
  const entryCount = Number(entryCountBig);
  let width: number | null = null;
  let height: number | null = null;

  for (let index = 0; index < entryCount; index += 1) {
    const entryOffset = ifdOffset + 8 + index * 20;
    const tag = littleEndian
      ? buffer.readUInt16LE(entryOffset)
      : buffer.readUInt16BE(entryOffset);
    if (tag !== 256 && tag !== 257) continue;

    const type = littleEndian
      ? buffer.readUInt16LE(entryOffset + 2)
      : buffer.readUInt16BE(entryOffset + 2);
    const count = littleEndian
      ? buffer.readBigUInt64LE(entryOffset + 4)
      : buffer.readBigUInt64BE(entryOffset + 4);
    if (count !== 1n) continue;
    const value = readTiffScalar(buffer, entryOffset + 12, type, byteOrder);
    if (value === null) continue;
    if (tag === 256) width = value;
    else height = value;
  }

  return width !== null && height !== null ? dimensions(width, height) : null;
}

function readTiffDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 4) return null;
  const byteOrderText = buffer.toString('ascii', 0, 2);
  const byteOrder: TiffByteOrder | null =
    byteOrderText === 'II' ? 'little' : byteOrderText === 'MM' ? 'big' : null;
  if (!byteOrder) return null;

  const littleEndian = byteOrder === 'little';
  const magic = littleEndian ? buffer.readUInt16LE(2) : buffer.readUInt16BE(2);
  if (magic === 42) return readClassicTiffDimensions(buffer, byteOrder);
  if (magic === 43) return readBigTiffDimensions(buffer, byteOrder);
  return null;
}

function readBmpDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 26 || buffer.toString('ascii', 0, 2) !== 'BM') return null;
  const dibHeaderSize = buffer.readUInt32LE(14);

  // OS/2 BITMAPCOREHEADER stores unsigned 16-bit dimensions.
  if (dibHeaderSize === 12) {
    if (buffer.length < 26) return null;
    return dimensions(buffer.readUInt16LE(18), buffer.readUInt16LE(20));
  }

  // Windows BITMAPINFOHEADER and compatible larger DIB headers.
  if (dibHeaderSize < 40 || buffer.length < 54 || buffer.readUInt16LE(26) !== 1) return null;
  const width = buffer.readInt32LE(18);
  const signedHeight = buffer.readInt32LE(22);
  if (width <= 0 || signedHeight === 0 || signedHeight === -0x80000000) return null;
  // A negative BMP height denotes a top-down bitmap, not a negative pixel size.
  return dimensions(width, Math.abs(signedHeight));
}

export function readImageDimensions(buffer: Buffer): ImageDimensions | null {
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer.toString('ascii', 1, 4) === 'PNG' &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    return dimensions(buffer.readUInt32BE(16), buffer.readUInt32BE(20));
  }
  if (
    buffer.length >= 10 &&
    (buffer.toString('ascii', 0, 6) === 'GIF87a' || buffer.toString('ascii', 0, 6) === 'GIF89a')
  ) {
    return dimensions(buffer.readUInt16LE(6), buffer.readUInt16LE(8));
  }
  if (buffer.length >= 30 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buffer.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return dimensions(u24le(buffer, 24) + 1, u24le(buffer, 27) + 1);
    if (chunk === 'VP8 ' && buffer[23] === 0x9d && buffer[24] === 0x01 && buffer[25] === 0x2a) {
      return dimensions(buffer.readUInt16LE(26) & 0x3fff, buffer.readUInt16LE(28) & 0x3fff);
    }
    if (chunk === 'VP8L' && buffer[20] === 0x2f) {
      const b1 = buffer[21], b2 = buffer[22], b3 = buffer[23], b4 = buffer[24];
      return dimensions(
        1 + (((b2 & 0x3f) << 8) | b1),
        1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6))
      );
    }
  }
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 <= buffer.length) {
      if (buffer[offset] !== 0xff) { offset += 1; continue; }
      const marker = buffer[offset + 1];
      offset += 2;
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > buffer.length) break;
      const length = buffer.readUInt16BE(offset);
      if (length < 2 || offset + length > buffer.length) break;
      if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
        if (length < 7) return null;
        return dimensions(buffer.readUInt16BE(offset + 5), buffer.readUInt16BE(offset + 3));
      }
      offset += length;
    }
  }

  return readBmpDimensions(buffer) ?? readTiffDimensions(buffer);
}
