const MEBIBYTE = 1024 * 1024;
const MAX_LOG_ROWS = 200;
const MAX_LOG_BYTES = 2 * MEBIBYTE;

const MAX_BOARD_BYTES = 10 * MEBIBYTE;

export type BoardSizeType = { stateBytes: number; logRows: number; logBytes: number };

export const isLogLong = ({ logRows, logBytes }: BoardSizeType): boolean =>
  logRows > MAX_LOG_ROWS || logBytes > MAX_LOG_BYTES;

export const canFit = ({ stateBytes, logBytes }: BoardSizeType, change: Uint8Array): boolean =>
  stateBytes + logBytes + change.byteLength <= MAX_BOARD_BYTES;

export const canReplace = ({ stateBytes }: BoardSizeType, merged: Uint8Array): boolean =>
  merged.byteLength <= Math.max(stateBytes, MAX_BOARD_BYTES);
