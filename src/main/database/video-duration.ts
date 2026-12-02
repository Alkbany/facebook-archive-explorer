interface AtomBox {
  type: string;
  payloadStart: number;
  end: number;
}

function readAtom(buffer: Buffer, offset: number, limit: number): AtomBox | null {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset + 8 > limit) return null;
  const size32 = buffer.readUInt32BE(offset);
  const type = buffer.toString('ascii', offset + 4, offset + 8);
  let headerSize = 8;
  let declaredSize: number;

  if (size32 === 1) {
    if (offset + 16 > limit) return null;
    const largeSize = buffer.readBigUInt64BE(offset + 8);
    if (largeSize > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    declaredSize = Number(largeSize);
    headerSize = 16;
  } else if (size32 === 0) {
    declaredSize = limit - offset;
  } else {
    declaredSize = size32;
  }

  if (declaredSize < headerSize) return null;
  const declaredEnd = offset + declaredSize;
  if (!Number.isSafeInteger(declaredEnd) || declaredEnd <= offset) return null;

  return { type, payloadStart: offset + headerSize, end: Math.min(declaredEnd, limit) };
}

function parseMovieHeaderDuration(buffer: Buffer, box: AtomBox): number | null {
  const payload = box.payloadStart;
  if (payload + 4 > box.end) return null;
  const version = buffer[payload];

  let timescale: number;
  let duration: bigint;
  if (version === 0) {
    if (payload + 20 > box.end) return null;
    timescale = buffer.readUInt32BE(payload + 12);
    duration = BigInt(buffer.readUInt32BE(payload + 16));
  } else if (version === 1) {
    if (payload + 32 > box.end) return null;
    timescale = buffer.readUInt32BE(payload + 20);
    duration = buffer.readBigUInt64BE(payload + 24);
  } else {
    return null;
  }

  if (timescale < 1 || duration < 1n || duration === 0xffffffffffffffffn) return null;
  const milliseconds = Number(duration) * 1000 / timescale;
  if (!Number.isFinite(milliseconds) || milliseconds <= 0 || milliseconds > Number.MAX_SAFE_INTEGER) return null;
  return Math.round(milliseconds);
}

function parseMovieBoxDuration(buffer: Buffer, atom: AtomBox): number | null {
  let childOffset = atom.payloadStart;
  while (childOffset + 8 <= atom.end) {
    const child = readAtom(buffer, childOffset, atom.end);
    if (!child) return null;
    if (child.type === 'mvhd') return parseMovieHeaderDuration(buffer, child);
    if (child.end <= childOffset) return null;
    childOffset = child.end;
  }
  return null;
}

/**
 * Reads MP4/MOV/M4V duration from an ISO-BMFF movie header in a bounded prefix.
 * Fast-start files commonly place moov near the start of the file.
 */
export function readMp4DurationMs(buffer: Buffer): number | null {
  let offset = 0;
  while (offset + 8 <= buffer.length) {
    const atom = readAtom(buffer, offset, buffer.length);
    if (!atom) return null;

    if (atom.type === 'moov') return parseMovieBoxDuration(buffer, atom);

    // A top-level atom extending beyond the supplied prefix means later bytes
    // are not at a known atom boundary, so do not scan arbitrary payload data.
    if (atom.end <= offset || atom.end >= buffer.length) return null;
    offset = atom.end;
  }
  return null;
}

/**
 * Finds and validates a complete moov atom inside a bounded suffix. This
 * supports ordinary non-fast-start MP4/MOV/M4V files without reading the full
 * video into memory. Candidate signatures are accepted only when the atom's
 * declared size fits completely inside the supplied suffix.
 */
export function readMp4DurationMsFromTail(buffer: Buffer): number | null {
  let typeOffset = buffer.indexOf('moov', 4, 'ascii');
  while (typeOffset >= 4) {
    const atomOffset = typeOffset - 4;
    const atom = readAtom(buffer, atomOffset, buffer.length);
    if (atom?.type === 'moov') {
      const size32 = buffer.readUInt32BE(atomOffset);
      const declaredSize = size32 === 0
        ? buffer.length - atomOffset
        : size32 === 1 && atomOffset + 16 <= buffer.length
          ? Number(buffer.readBigUInt64BE(atomOffset + 8))
          : size32;
      const complete = Number.isSafeInteger(declaredSize) &&
        declaredSize >= atom.payloadStart - atomOffset &&
        atomOffset + declaredSize <= buffer.length;
      if (complete) {
        const duration = parseMovieBoxDuration(buffer, atom);
        if (duration !== null) return duration;
      }
    }
    typeOffset = buffer.indexOf('moov', typeOffset + 4, 'ascii');
  }
  return null;
}


interface EbmlVint {
  length: number;
  value: bigint;
  unknownSize: boolean;
}

function readEbmlVint(buffer: Buffer, offset: number, identifier: boolean): EbmlVint | null {
  if (offset < 0 || offset >= buffer.length) return null;
  const first = buffer[offset];
  if (first === 0) return null;
  let marker = 0x80;
  let length = 1;
  while ((first & marker) === 0 && length <= 8) {
    marker >>= 1;
    length += 1;
  }
  if (length > 8 || offset + length > buffer.length || (identifier && length > 4)) return null;

  let value = BigInt(identifier ? first : first & (marker - 1));
  for (let index = 1; index < length; index += 1) {
    value = (value << 8n) | BigInt(buffer[offset + index]);
  }
  const unknownSize = !identifier && value === (1n << BigInt(7 * length)) - 1n;
  return { length, value, unknownSize };
}

interface EbmlElement {
  id: bigint;
  dataStart: number;
  end: number;
  unknownSize: boolean;
}

function readEbmlElement(buffer: Buffer, offset: number, parentEnd: number): EbmlElement | null {
  const id = readEbmlVint(buffer, offset, true);
  if (!id) return null;
  const sizeOffset = offset + id.length;
  const size = readEbmlVint(buffer, sizeOffset, false);
  if (!size) return null;
  const dataStart = sizeOffset + size.length;
  if (dataStart > parentEnd || dataStart > buffer.length) return null;
  if (size.unknownSize) {
    return { id: id.value, dataStart, end: parentEnd, unknownSize: true };
  }
  if (size.value > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  const declaredEnd = dataStart + Number(size.value);
  if (!Number.isSafeInteger(declaredEnd) || declaredEnd < dataStart) return null;
  return {
    id: id.value,
    dataStart,
    end: Math.min(declaredEnd, parentEnd, buffer.length),
    unknownSize: false
  };
}

function readEbmlUnsignedInteger(buffer: Buffer, start: number, end: number): bigint | null {
  const length = end - start;
  if (length < 1 || length > 8 || end > buffer.length) return null;
  let value = 0n;
  for (let index = start; index < end; index += 1) {
    value = (value << 8n) | BigInt(buffer[index]);
  }
  return value;
}

function parseWebmInfoDuration(buffer: Buffer, info: EbmlElement): number | null {
  let timecodeScale = 1_000_000n;
  let durationValue: number | null = null;
  let offset = info.dataStart;

  while (offset < info.end) {
    const child = readEbmlElement(buffer, offset, info.end);
    if (!child || child.end <= offset) return null;
    if (child.id === 0x2ad7b1n) {
      const parsed = readEbmlUnsignedInteger(buffer, child.dataStart, child.end);
      if (parsed === null || parsed === 0n) return null;
      timecodeScale = parsed;
    } else if (child.id === 0x4489n) {
      const length = child.end - child.dataStart;
      if (length === 4) durationValue = buffer.readFloatBE(child.dataStart);
      else if (length === 8) durationValue = buffer.readDoubleBE(child.dataStart);
      else return null;
    }
    offset = child.end;
    if (child.unknownSize) break;
  }

  if (durationValue === null || !Number.isFinite(durationValue) || durationValue <= 0) return null;
  const milliseconds = durationValue * Number(timecodeScale) / 1_000_000;
  if (!Number.isFinite(milliseconds) || milliseconds <= 0 || milliseconds > Number.MAX_SAFE_INTEGER) return null;
  return Math.round(milliseconds);
}

/**
 * Reads WebM/Matroska Segment Info from the bounded file prefix. The parser
 * accepts only files declaring the matching EBML DocType and never scans
 * arbitrary cluster payload for duration signatures.
 */
export function readWebmDurationMs(buffer: Buffer): number | null {
  const header = readEbmlElement(buffer, 0, buffer.length);
  if (!header || header.id !== 0x1a45dfa3n || header.unknownSize) return null;

  let documentType: string | null = null;
  let headerOffset = header.dataStart;
  while (headerOffset < header.end) {
    const child = readEbmlElement(buffer, headerOffset, header.end);
    if (!child || child.end <= headerOffset) return null;
    if (child.id === 0x4282n) documentType = buffer.toString('ascii', child.dataStart, child.end);
    headerOffset = child.end;
  }
  if (documentType !== 'webm' && documentType !== 'matroska') return null;

  const segment = readEbmlElement(buffer, header.end, buffer.length);
  if (!segment || segment.id !== 0x18538067n) return null;
  let offset = segment.dataStart;
  while (offset < segment.end) {
    const child = readEbmlElement(buffer, offset, segment.end);
    if (!child || child.end <= offset) return null;
    if (child.id === 0x1549a966n) return parseWebmInfoDuration(buffer, child);
    offset = child.end;
    if (child.unknownSize) break;
  }
  return null;
}

interface RiffChunk {
  id: string;
  dataStart: number;
  end: number;
  declaredEnd: number;
}

function readRiffChunk(buffer: Buffer, offset: number, parentEnd: number): RiffChunk | null {
  if (offset < 0 || offset + 8 > parentEnd || offset + 8 > buffer.length) return null;
  const id = buffer.toString('ascii', offset, offset + 4);
  const size = buffer.readUInt32LE(offset + 4);
  const dataStart = offset + 8;
  const declaredEnd = dataStart + size;
  if (!Number.isSafeInteger(declaredEnd) || declaredEnd < dataStart) return null;
  return { id, dataStart, end: Math.min(declaredEnd, parentEnd, buffer.length), declaredEnd };
}

function scanAviChunks(buffer: Buffer, start: number, end: number, depth: number): number | null {
  if (depth > 8) return null;
  let offset = start;
  while (offset + 8 <= end && offset + 8 <= buffer.length) {
    const chunk = readRiffChunk(buffer, offset, end);
    if (!chunk) return null;
    if (chunk.id === 'avih' && chunk.declaredEnd <= end && chunk.declaredEnd <= buffer.length) {
      if (chunk.declaredEnd - chunk.dataStart < 40) return null;
      const microsecondsPerFrame = buffer.readUInt32LE(chunk.dataStart);
      const totalFrames = buffer.readUInt32LE(chunk.dataStart + 16);
      if (microsecondsPerFrame === 0 || totalFrames === 0) return null;
      const durationMicroseconds = BigInt(microsecondsPerFrame) * BigInt(totalFrames);
      const milliseconds = Number(durationMicroseconds) / 1000;
      return Number.isFinite(milliseconds) && milliseconds > 0 &&
        milliseconds <= Number.MAX_SAFE_INTEGER ? Math.round(milliseconds) : null;
    }
    if (chunk.id === 'LIST' && chunk.end - chunk.dataStart >= 4) {
      const listType = buffer.toString('ascii', chunk.dataStart, chunk.dataStart + 4);
      if (listType === 'hdrl' || listType === 'strl') {
        const nested = scanAviChunks(buffer, chunk.dataStart + 4, chunk.end, depth + 1);
        if (nested !== null) return nested;
      }
    }
    // RIFF chunks are word aligned. If a chunk is cut by the bounded prefix,
    // later offsets are not trustworthy and scanning stops.
    if (chunk.declaredEnd > buffer.length || chunk.declaredEnd > end) return null;
    const next = chunk.declaredEnd + (chunk.declaredEnd % 2);
    if (next <= offset || next > end) return null;
    offset = next;
  }
  return null;
}

/** Reads the AVI main-header duration from a bounded RIFF/AVI header. */
export function readAviDurationMs(buffer: Buffer): number | null {
  if (buffer.length < 12 || buffer.toString('ascii', 0, 4) !== 'RIFF' ||
      buffer.toString('ascii', 8, 12) !== 'AVI ') return null;
  const riffSize = buffer.readUInt32LE(4);
  if (riffSize < 4) return null;
  const riffEnd = Math.min(8 + riffSize, buffer.length);
  return scanAviChunks(buffer, 12, riffEnd, 0);
}

/** Dispatches to bounded duration readers for the supported video containers. */
export function readVideoDurationMs(buffer: Buffer): number | null {
  if (buffer.length >= 4 && buffer.toString('ascii', 0, 4) === 'RIFF') {
    return readAviDurationMs(buffer);
  }
  if (buffer.length >= 4 && buffer.readUInt32BE(0) === 0x1a45dfa3) {
    return readWebmDurationMs(buffer);
  }
  // MP4/MOV/M4V/3GP/3GPP share the ISO-BMFF movie-header duration structure.
  return readMp4DurationMs(buffer);
}
