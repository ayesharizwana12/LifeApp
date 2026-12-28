module.exports = {
  preset: 'jest-expo/node',
  testMatch: ['<rootDir>/tests/unit/**/*.test.ts?(x)'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  transformIgnorePatterns: ['node_modules/(?!(uuid|expo.*|@expo.*|react-native.*|@react-native.*)/)'],
};
