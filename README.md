# Simple Web-Based Editor

![screeshot.png](screenshot.png)

A web-based text editor built from scratch with TypeScript. It's got a proper document model, handles Unicode like a champ, and has full undo/redo support.

## What is this?

This is an experiment in building a text editor the "right" way. Instead of just slapping `contenteditable` on a div and calling it a day, this project implements a real document model using **runs** (lines of text) and proper cursor tracking.

### The cool parts:

- **Grapheme-aware text handling** - Uses `Intl.Segmenter` so it doesn't choke on emoji, accented characters, or CJK input
- **Composition event support** - Works properly with IME input (you know, for typing Chinese, Japanese, etc.)
- **Full undo/redo** - Actually tracks your changes and lets you go back and forth
- **Cursor positioning** - Tracks where you are with `{run, col}` coordinates
- **localStorage persistence** - Your work gets saved automatically

## Tech Stack

- **TypeScript** - Because types are nice
- **Vite** - Fast dev server and builds
- **Jest + fast-check** - Unit tests and property-based testing

## Project Structure

```
/src
├── main.ts           # Entry point, sets up DOM events
├── document.ts       # SuperDocument - the main editor logic
├── buffer.ts         # DocumentBuffer - low-level data storage
├── cursor.ts         # Cursor position tracking
├── undoRedoStack.ts  # Undo/redo implementation
├── string.ts         # Grapheme segmentation helpers
└── *.test.ts         # Tests
```

## Running it

```bash
# Install deps
npm install

# Dev server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## Version History

**v0.0.2** (current) - Second attempt at the document model using runs and offsets. Passes all tests including property tests, and undo/redo works correctly.

We moved on from this version because handling rich text formatting (bold, italic, etc.) with this data model got tricky. But as a plain text editor, it works great!

## How it works

The editor uses a **run-based document model**:
- A document is an array of runs (lines)
- Each run is an array of grapheme characters
- Cursor position is tracked as `{run: number, col: number}`

When you type, the editor:
1. Captures input via a hidden input element
2. Updates the document model
3. Re-renders the visible content with cursor positioning
4. Saves to localStorage

The undo/redo system tracks two types of operations:
- `single_run` - Changes within one line
- `multi_run` - Changes across multiple lines

This lets you undo/redo with proper cursor restoration.
