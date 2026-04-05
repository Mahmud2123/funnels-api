// This one line handles Headers, Request, Response, and Fetch
require('cross-fetch/polyfill');

// Manually define the missing Stream global if it's still complaining
if (typeof global.ReadableStream === 'undefined') {
  const { ReadableStream } = require('node:stream/web');
  global.ReadableStream = ReadableStream;
}

require('dotenv').config({ path: '.env.test' });