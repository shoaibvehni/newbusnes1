module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: ['controllers/**/*.js', 'middleware/**/*.js', 'routes/**/*.js'],
  coverageDirectory: 'coverage',
};
