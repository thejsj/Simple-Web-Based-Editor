export const assert = (assertion: () => boolean, message?: string): void => {
  if (!assertion()) {
    throw new Error(message || "Assertion failed")
  }
}

type ScalarValue = string | number | boolean | Date

export const assertEqual = (
  a: ScalarValue,
  b: ScalarValue,
  message?: string,
): void => {
  assert(() => a === b, message || `Passed values must be equal: ${a}, ${b}`)
}

/**
 * Counts the number of graphemes (visual characters) in a string.
 * This properly handles surrogate pairs, combining marks, and other
 * complex Unicode scenarios where JavaScript's native .length property falls short.
 */
function countGraphemes(str: string): number | null {
  // Use the Intl.Segmenter API which is designed for this purpose
  // The "grapheme" granularity option ensures we count visible characters
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    })
    const segments = segmenter.segment(str)
    return Array.from(segments).length
  }
  return null
}

export const assertStrHasExactly1Graphemes = (str: string): string => {
  const graphemeCount = countGraphemes(str)
  if (graphemeCount !== null) {
    assertEqual(
      graphemeCount,
      1,
      "String cannot be of any other length other than 1",
    )
  }
  return str
}

export const assertArrOf1GrapehemeStrs = (arr: string[]): string[] => {
  assert(
    () => arr.every((x) => assertStrHasExactly1Graphemes(x)),
    "Array must only contain 1 char graphemes",
  )
  return arr
}

export const assertArrOfArrOf1GrapehemeStrs = (arr: string[][]): string[][] => {
  assert(
    () => arr.every((x) => assertArrOf1GrapehemeStrs(x)),
    "Array of array must only contain 1 char graphemes",
  )
  return arr
}

export const assertStrNotEmpty = (str: string): string => {
  assert(() => str.length > 0, "String cannot have a length of 0")
  return str
}

export const assertNotNull = <T>(
  value: T,
  message?: string,
): NonNullable<T> => {
  assert(() => value !== null, message || "Passed value must not be null")
  return value as NonNullable<T>
}

export const assertNull = (value: any, message?: string): null => {
  assert(() => value === null, message || "Passed value must be null")
  return value as null
}

export const assertArrIsNotEmpty = (array: any[], message?: string): void => {
  assert(
    () => array.length > 0,
    message || "Passed array must have length higher than 1",
  )
}

export const assertTruthy = (value: any, message?: string): void => {
  const msg = message || "Passed value must be truthy"
  assert(() => !!value, msg)
}
