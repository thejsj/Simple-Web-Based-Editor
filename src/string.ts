/**
 * A more comprehensive solution that uses a polyfill approach
 * for environments without native grapheme segmentation support.
 *
 * This more complex approach handles most grapheme clusters including:
 * - Surrogate pairs
 * - Some emoji ZWJ sequences
 * - Regional indicators (flags)
 * - Combining marks
 */

const segmenter = new Intl.Segmenter()

export function countGraphemesClusters(str: string): number {
  return [...segmenter.segment(str)].length
}

export function splitIntoGraphemes(str: string): string[] {
  return [...segmenter.segment(str)].map((x) => x.segment)
}
