// Vercel serverless function entry point
const app = require('../dist/src/index.ts').default || require('../dist/src/index.ts');

module.exports = app;


