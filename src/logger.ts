export type LoggerLevel = "debug" | "info" | "warn" | "error"

const LOGGER_LEVEL_VALUE: Record<LoggerLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

const LEVEL: LoggerLevel = "warn"

const COLORS = {
  info: "color: #0288d1; font-weight: bold", // Blue
  debug: "color: #2e7d32; font-weight: bold", // Green
  warn: "color: #ed6c02; font-weight: bold", // Orange
  error: "color: #d32f2f; font-weight: bold", // Red
}

export const Logger = {
  debug(...args: any[]) {
    if (LOGGER_LEVEL_VALUE[LEVEL] >= LOGGER_LEVEL_VALUE.debug) {
      return
    }
    Logger.log("DEBUG", COLORS.debug, ...args)
  },

  info(...args: any[]) {
    if (LOGGER_LEVEL_VALUE[LEVEL] >= LOGGER_LEVEL_VALUE.info) {
      return
    }
    Logger.log("INFO", COLORS.info, ...args)
  },

  warn(...args: any[]) {
    if (LOGGER_LEVEL_VALUE[LEVEL] >= LOGGER_LEVEL_VALUE.warn) {
      return
    }
    Logger.log("WARN", COLORS.warn, ...args)
  },

  error(...args: any[]) {
    if (LOGGER_LEVEL_VALUE[LEVEL] >= LOGGER_LEVEL_VALUE.error) {
      return
    }
    Logger.log("ERROR", COLORS.error, ...args)
  },

  log(prefix: string, colorStyle: string, ...args: any[]) {
    // If the first argument is a string, we can incorporate it into the styled prefix
    if (typeof args[0] === "string") {
      console.log(
        `%c[${prefix}]%c ${args[0]}`,
        colorStyle,
        "color: inherit",
        ...args.slice(1),
      )
    } else {
      // Otherwise, we just show the prefix and then all arguments
      console.log(`%c[${prefix}]`, colorStyle, ...args)
    }
  },
}
