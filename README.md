# aimagicx-openai-converter

A proxy server that converts OpenAI API requests to aimagicx API requests, allowing you to use OpenAI-compatible clients with the aimagicx API.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure your API keys in the `.env` file:
```
AIMAGICX_API_KEY=your-actual-aimagicx-api-key-here
API_KEYS=sk-your-api-key-1,sk-your-api-key-2,sk-your-api-key-3
```
Copy `.env.example` to `.env` and update the values.

3. Start the server:
```bash
npm start
```

The server will run on `http://localhost:3000`

## Usage

Send requests to `http://localhost:3000/v1/chat/completions` using the OpenAI API format with API key authentication:

```bash
# Non-streaming request
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-your-api-key-1" \
  -d '{
    "model": "4o-mini",
    "messages": [
      {
        "role": "user",
        "content": "Hello, AI!"
      }
    ]
  }'

# Streaming request
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-your-api-key-1" \
  -H "Accept: text/event-stream" \
  -d '{
    "model": "4o-mini",
    "messages": [
      {
        "role": "user",
        "content": "Hello, AI!"
      }
    ],
    "stream": true
  }'
```

## API Endpoint

- **POST** `/v1/chat/completions` - Accepts OpenAI-compatible chat completion requests and forwards them to aimagicx API
  - Supports both streaming (`stream: true`) and non-streaming requests
  - Streaming requests return Server-Sent Events (SSE) format

## Environment Variables

- `AIMAGICX_API_KEY` - Your aimagicx API key (required)
- `API_KEYS` - Comma-separated list of API keys for client authentication (required)
- `PORT` - Port to run the server on (default: 3000)

## Project Structure

```
aimagicx-openai-converter/
├── src/
│   └── index.ts          # Main server file
├── .env                  # Environment variables
├── .gitignore           # Git ignore rules
├── package.json         # Dependencies and scripts
├── tsconfig.json        # TypeScript configuration
└── README.md           # This file
```

## Scripts

- `npm start` - Start the development server with ts-node
- `npm run build` - Compile TypeScript to JavaScript
- `npm run serve` - Run the compiled JavaScript

## Authentication

The API is protected with API key authentication similar to OpenAI's API:

- Include an `Authorization: Bearer sk-your-api-key` header in all requests
- API keys are configured in the `API_KEYS` environment variable (comma-separated)
- Invalid or missing API keys return 401 errors with OpenAI-compatible error format

## Testing

Test scripts are included to verify functionality:

```bash
# Test authentication
node test-auth.js

# Test streaming functionality
node test-stream.js
```

### Streaming Test

The streaming test script demonstrates:
- Real-time streaming response handling
- SSE (Server-Sent Events) format parsing
- Comparison between streaming and non-streaming responses

Make sure the server is running before testing:
```bash
npm start
```

## Notes

- This proxy only extracts the last user message from the conversation history
- Token usage statistics are not provided as aimagicx doesn't return them in the same format
- Make sure to replace the placeholder API keys in the `.env` file with your actual keys
- Streaming support requires the `stream: true` parameter in the request body
- The proxy converts aimagicx streaming format to OpenAI-compatible streaming format