export default {
  preset: "ts-jest",
  roots: ["<rootDir>/src"],
  testMatch: ["**/?(*.)+(spec|test).ts"],
  testEnvironment: "node",
  transform: {
    "^.+\\.ts$": "ts-jest",
  },
}
