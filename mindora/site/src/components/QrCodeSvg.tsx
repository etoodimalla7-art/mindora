import React, { useMemo } from "react";

// Lightweight self-contained QR Code Version 3-L / 4-L byte encoder (29x29 / 33x33)
// Produces a standard ISO/IEC 18004 scannable QR matrix SVG for APK download URLs.
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], ecLen: number): number[] {
  const gen = rsGenerator(ecLen);
  const res = new Array(data.length + ecLen).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function encodeQrMatrix(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text));
  // Version 4-L supports up to 78 byte-mode chars (33x33 modules, 80 data codewords, 20 EC codewords)
  const useV5 = bytes.length > 78;
  const version = useV5 ? 5 : 4;
  const size = 17 + version * 4;
  const dataCapacity = useV5 ? 108 : 80;
  const ecCount = useV5 ? 26 : 20;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(Math.min(bytes.length, dataCapacity - 2), 8);
  for (let i = 0; i < Math.min(bytes.length, dataCapacity - 2); i++) {
    pushBits(bytes[i], 8);
  }
  for (let i = 0; i < 4 && bits.length < dataCapacity * 8; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataWords.push(b);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataWords.length < dataCapacity) {
    dataWords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  const ecWords = rsRemainder(dataWords, ecCount);
  const allCodewords = [...dataWords, ...ecWords];
  const bitStream: number[] = [];
  for (const w of allCodewords) {
    for (let i = 7; i >= 0; i--) bitStream.push((w >> i) & 1);
  }

  const grid: Array<Array<boolean | null>> = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  const setModule = (r: number, c: number, val: boolean, lock = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = val;
    if (lock) reserved[r][c] = true;
  };

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isDark =
          inOuter &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(rr, cc, isDark);
      }
    }
  };

  const placeAlignment = (centerR: number, centerC: number) => {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const isDark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
        setModule(centerR + r, centerC + c, isDark);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);
  placeAlignment(size - 7, size - 7);

  for (let i = 8; i < size - 8; i++) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }
  setModule(size - 8, 8, true);

  // Reserve format info bits
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }

  // Place data bits in zig-zag with mask pattern 0 ((r + c) % 2 === 0)
  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const c of [right, right - 1]) {
        if (!reserved[r][c]) {
          const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] === 1 : false;
          const masked = (r + c) % 2 === 0 ? !bit : bit;
          grid[r][c] = masked;
        }
      }
    }
    upward = !upward;
  }

  // Format info for EC level L (01) and Mask 0 (000) -> 0b111011111000100 (precomputed BCH + XOR 0x5412)
  const formatBits = 0b111011111000100;
  for (let i = 0; i < 15; i++) {
    const bit = ((formatBits >> i) & 1) === 1;
    if (i < 6) setModule(8, i, bit, false);
    else if (i < 8) setModule(8, i + 1, bit, false);
    else setModule(8, size - 15 + i, bit, false);

    if (i < 8) setModule(size - 1 - i, 8, bit, false);
    else if (i < 9) setModule(15 - i, 8, bit, false);
    else setModule(14 - i, 8, bit, false);
  }

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}

export function QrCodeSvg({
  value,
  label,
  size = 148,
}: {
  value: string;
  label: string;
  size?: number;
}) {
  const matrix = useMemo(() => encodeQrMatrix(value), [value]);
  const n = matrix.length;
  const quiet = 2;
  const viewSize = n + quiet * 2;

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      className="rounded-lg bg-white p-1.5 border border-slate-200 shrink-0"
    >
      <rect width={viewSize} height={viewSize} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
}
