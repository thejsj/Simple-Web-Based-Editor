export class CursorPosition {
  run: number
  col: number

  constructor(run: number, col: number) {
    this.run = run
    this.col = col
  }

  clone(): CursorPosition {
    return new CursorPosition(this.run, this.col)
  }

  static init(): CursorPosition {
    return new CursorPosition(0, 0)
  }
}
