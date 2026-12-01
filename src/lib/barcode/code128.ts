/**
 * Code 128 (Subset B) Barcode Generator
 * Conforms to ISO/IEC 15417 Code 128 International Standard.
 * Supports alphanumeric SKU strings with quiet zones (minimum 10 modules / >= 2.5mm).
 */

const CODE128_PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112"
];

const START_CODE_B = 104;
const STOP_CODE = 106;

export interface Code128Options {
  height?: number;
  moduleWidth?: number;
  quietZoneModules?: number;
  color?: string;
  backgroundColor?: string;
}

/**
 * Validates whether the text can be encoded in Code 128 Subset B (ASCII 32 to 126).
 */
export function isCode128BCompliant(text: string): boolean {
  if (!text || text.length === 0) return false;
  return /^[\x20-\x7E]+$/.test(text);
}

/**
 * Encodes text into Code 128 symbols including Start B, Checksum modulo 103, and Stop code.
 */
export function encodeCode128B(text: string): { symbols: number[]; patternString: string; totalModules: number } {
  if (!isCode128BCompliant(text)) {
    throw new Error(`Text "${text}" contains characters outside Code 128 Subset B (ASCII 32-126).`);
  }

  const values: number[] = [];
  let checksumSum = START_CODE_B;

  for (let i = 0; i < text.length; i++) {
    const val = text.charCodeAt(i) - 32;
    values.push(val);
    checksumSum += (i + 1) * val;
  }

  const checksum = checksumSum % 103;
  const symbols = [START_CODE_B, ...values, checksum, STOP_CODE];

  let patternString = "";
  for (const s of symbols) {
    patternString += CODE128_PATTERNS[s];
  }

  // Calculate total modules: each data symbol is 11 modules, stop code is 13 modules
  const totalModules = (symbols.length - 1) * 11 + 13;

  return { symbols, patternString, totalModules };
}

/**
 * Generates an SVG string representation of a Code 128 barcode.
 * Includes quiet zones on left and right for scanner reliability.
 */
export function generateCode128Svg(text: string, options: Code128Options = {}): string {
  const {
    height = 50,
    moduleWidth = 2,
    quietZoneModules = 10, // Minimum 10 modules or 2.5mm per ISO standard
    color = "#000000",
    backgroundColor = "transparent",
  } = options;

  const { patternString, totalModules } = encodeCode128B(text);

  const totalWidthModules = totalModules + quietZoneModules * 2;
  const totalWidth = totalWidthModules * moduleWidth;

  let rects = "";
  let currentX = quietZoneModules * moduleWidth;
  let isBar = true;

  for (let i = 0; i < patternString.length; i++) {
    const widthModules = parseInt(patternString[i], 10);
    const barWidth = widthModules * moduleWidth;

    if (isBar) {
      rects += `<rect x="${currentX}" y="0" width="${barWidth}" height="${height}" fill="${color}" />`;
    }

    currentX += barWidth;
    isBar = !isBar;
  }

  const bgRect = backgroundColor !== "transparent"
    ? `<rect width="${totalWidth}" height="${height}" fill="${backgroundColor}" />`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height}" width="${totalWidth}" height="${height}" shape-rendering="crispEdges">${bgRect}${rects}</svg>`;
}

/**
 * Generates a Data URI (Base64) for Code 128 SVG.
 */
export function generateCode128DataUri(text: string, options: Code128Options = {}): string {
  const svg = generateCode128Svg(text, options);
  const base64 = Buffer.from(svg).toString("base64");
  return `data:image/svg+xml;base64,${base64}`;
}
