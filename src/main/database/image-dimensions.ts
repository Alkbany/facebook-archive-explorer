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


interface IsoImageBox {
  type: string;
  payloadStart: number;
  end: number;
}

/** Reads a complete ISO-BMFF box without following offsets outside the prefix. */
function readIsoImageBox(buffer: Buffer, offset: number, parentEnd: number): IsoImageBox | null {
  if (offset < 0 || offset + 8 > parentEnd || offset + 8 > buffer.length) return null;
  const size32 = buffer.readUInt32BE(offset);
  const type = buffer.toString('ascii', offset + 4, offset + 8);
  let headerSize = 8;
  let size: bigint;
  if (size32 === 1) {
    if (offset + 16 > parentEnd || offset + 16 > buffer.length) return null;
    size = buffer.readBigUInt64BE(offset + 8);
    headerSize = 16;
  } else if (size32 === 0) {
    return null;
  } else {
    size = BigInt(size32);
  }
  if (size < BigInt(headerSize) || size > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  const end = offset + Number(size);
  if (!Number.isSafeInteger(end) || end > parentEnd || end > buffer.length) return null;
  return { type, payloadStart: offset + headerSize, end };
}

function readHeifFileType(buffer: Buffer): boolean {
  const box = readIsoImageBox(buffer, 0, buffer.length);
  if (!box || box.type !== 'ftyp' || box.end - box.payloadStart < 8) return false;
  const payload = box.payloadStart;
  const brands = [buffer.toString('ascii', payload, payload + 4)];
  for (let offset = payload + 8; offset + 4 <= box.end; offset += 4) {
    brands.push(buffer.toString('ascii', offset, offset + 4));
  }
  return brands.some((brand) =>
    ['mif1', 'mif2', 'msf1', 'heic', 'heix', 'hevc', 'hevx', 'avif', 'avis'].includes(brand)
  );
}

function readHeifPrimaryItemId(buffer: Buffer, pitm: IsoImageBox): number | null {
  if (pitm.payloadStart + 6 > pitm.end) return null;
  const version = buffer[pitm.payloadStart];
  if (version === 0) return buffer.readUInt16BE(pitm.payloadStart + 4);
  if (version === 1 && pitm.payloadStart + 8 <= pitm.end) {
    return buffer.readUInt32BE(pitm.payloadStart + 4);
  }
  return null;
}

function readHeifPropertyTypes(
  buffer: Buffer,
  ipco: IsoImageBox
): Array<{ type: string; dimensions: ImageDimensions | null }> | null {
  const properties: Array<{ type: string; dimensions: ImageDimensions | null }> = [];
  let offset = ipco.payloadStart;
  while (offset < ipco.end) {
    const property = readIsoImageBox(buffer, offset, ipco.end);
    if (!property || property.end <= offset) return null;
    let size: ImageDimensions | null = null;
    if (property.type === 'ispe' && property.end - property.payloadStart >= 12) {
      size = dimensions(
        buffer.readUInt32BE(property.payloadStart + 4),
        buffer.readUInt32BE(property.payloadStart + 8)
      );
    }
    properties.push({ type: property.type, dimensions: size });
    offset = property.end;
  }
  return properties;
}

/** Finds the ispe property associated with the pitm primary image item. */
function readHeifPrimaryItemDimensions(
  buffer: Buffer,
  ipma: IsoImageBox,
  primaryItemId: number,
  properties: Array<{ type: string; dimensions: ImageDimensions | null }>
): ImageDimensions | null {
  if (ipma.payloadStart + 8 > ipma.end) return null;
  const version = buffer[ipma.payloadStart];
  const flags = (buffer[ipma.payloadStart + 1] << 16) |
    (buffer[ipma.payloadStart + 2] << 8) | buffer[ipma.payloadStart + 3];
  if (version > 1) return null;
  const entryCount = buffer.readUInt32BE(ipma.payloadStart + 4);
  let offset = ipma.payloadStart + 8;
  let primaryDimensions: ImageDimensions | null = null;

  for (let entry = 0; entry < entryCount; entry += 1) {
    const itemIdSize = version < 1 ? 2 : 4;
    if (offset + itemIdSize + 1 > ipma.end) return null;
    const itemId = version < 1 ? buffer.readUInt16BE(offset) : buffer.readUInt32BE(offset);
    offset += itemIdSize;
    const associationCount = buffer[offset];
    offset += 1;
    const wideAssociations = (flags & 1) !== 0;
    const associationSize = wideAssociations ? 2 : 1;
    if (offset + associationCount * associationSize > ipma.end) return null;

    for (let association = 0; association < associationCount; association += 1) {
      const raw = wideAssociations ? buffer.readUInt16BE(offset) : buffer[offset];
      offset += associationSize;
      const propertyIndex = wideAssociations ? raw & 0x7fff : raw & 0x7f;
      if (itemId !== primaryItemId || propertyIndex === 0) continue;
      const property = properties[propertyIndex - 1];
      if (!property) return null;
      if (property.type !== 'ispe' || !property.dimensions) continue;
      if (primaryDimensions) return null;
      primaryDimensions = property.dimensions;
    }
  }
  return primaryDimensions;
}

/**
 * Reads HEIF/HEIC/AVIF dimensions from the primary item's associated ispe
 * property. Thumbnail or auxiliary ispe dimensions are never substituted.
 */
function readHeifDimensions(buffer: Buffer): ImageDimensions | null {
  if (!readHeifFileType(buffer)) return null;
  let offset = 0;
  let meta: IsoImageBox | null = null;
  while (offset < buffer.length) {
    const box = readIsoImageBox(buffer, offset, buffer.length);
    if (!box || box.end <= offset) break;
    if (box.type === 'meta') {
      meta = box;
      break;
    }
    offset = box.end;
  }
  if (!meta || meta.payloadStart + 4 > meta.end) return null;

  let primaryItemId: number | null = null;
  let ipco: IsoImageBox | null = null;
  let ipma: IsoImageBox | null = null;
  offset = meta.payloadStart + 4;
  while (offset < meta.end) {
    const child = readIsoImageBox(buffer, offset, meta.end);
    if (!child || child.end <= offset) return null;
    if (child.type === 'pitm') primaryItemId = readHeifPrimaryItemId(buffer, child);
    if (child.type === 'iprp') {
      let propertyOffset = child.payloadStart;
      while (propertyOffset < child.end) {
        const propertyBox = readIsoImageBox(buffer, propertyOffset, child.end);
        if (!propertyBox || propertyBox.end <= propertyOffset) return null;
        if (propertyBox.type === 'ipco') ipco = propertyBox;
        if (propertyBox.type === 'ipma') ipma = propertyBox;
        propertyOffset = propertyBox.end;
      }
    }
    offset = child.end;
  }
  if (primaryItemId === null || !ipco || !ipma) return null;
  const properties = readHeifPropertyTypes(buffer, ipco);
  if (!properties) return null;
  return readHeifPrimaryItemDimensions(buffer, ipma, primaryItemId, properties);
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

  return readBmpDimensions(buffer) ?? readTiffDimensions(buffer) ?? readHeifDimensions(buffer);
}
