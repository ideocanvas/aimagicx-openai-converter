import express, { Request, Response } from 'express';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const AIMAGICX_API_KEY = process.env.AIMAGICX_API_KEY;
const AIMAGICX_API_URL = 'https://beta.aimagicx.com/api/v1/chat';
const API_KEYS = process.env.API_KEYS ? process.env.API_KEYS.split(',') : [];

// Authentication middleware similar to OpenAI API
const authenticateApiKey = (req: Request, res: Response, next: Function) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      error: {
        message: 'You must provide an API key. You can find your API key at https://platform.openai.com/account/api-keys.',
        type: 'invalid_request_error',
        param: null,
        code: 'missing_api_key'
      }
    });
  }

  const token = authHeader.replace(/^Bearer\s+/i, '');

  if (!API_KEYS.includes(token)) {
    return res.status(401).json({
      error: {
        message: 'Incorrect API key provided. You can find your API key at https://platform.openai.com/account/api-keys.',
        type: 'invalid_request_error',
        param: null,
        code: 'invalid_api_key'
      }
    });
  }

  next();
};

// Health endpoint - no authentication required
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'aimagicx-openai-converter',
    version: '1.0.0'
  });
});

app.post('/v1/chat/completions', authenticateApiKey, async (req: Request, res: Response) => {
  if (!AIMAGICX_API_KEY) {
    return res.status(500).json({ error: 'AIMAGICX_API_KEY is not set in the environment variables.' });
  }

  const { model, messages, stream } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'The `messages` field is required and must be a non-empty array.' });
  }

  // Extract the last user message to send to the aimagicx API.
  const lastUserMessage = messages.filter(m => m.role === 'user').pop();

  if (!lastUserMessage) {
      return res.status(400).json({ error: "No user message found in the 'messages' array." });
  }

  const aimagicxRequestBody = {
    model: model,
    message: lastUserMessage.content,
    stream: stream || false,
  };

  try {
    if (stream) {
      // Handle streaming request
      await handleStreamingRequest(req, res, aimagicxRequestBody);
    } else {
      // Handle non-streaming request
      await handleNonStreamingRequest(req, res, aimagicxRequestBody);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'An error occurred while communicating with the aimagicx API.' });
  }
});

async function handleNonStreamingRequest(req: Request, res: Response, aimagicxRequestBody: any) {
  const response = await fetch(AIMAGICX_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AIMAGICX_API_KEY}`,
    },
    body: JSON.stringify(aimagicxRequestBody),
  });

  const aimagicxResponse = await response.json() as { message: string };

  const openAICompatibleResponse = {
    id: `chatcmpl-${Date.now()}`,
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model: aimagicxRequestBody.model,
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content: aimagicxResponse.message,
        },
        finish_reason: 'stop',
      },
    ],
    usage: {
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
    },
  };

  res.json(openAICompatibleResponse);
}

async function handleStreamingRequest(req: Request, res: Response, aimagicxRequestBody: any) {
  // Set headers for Server-Sent Events (SSE)
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

  const response = await fetch(AIMAGICX_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AIMAGICX_API_KEY}`,
      'Accept': 'text/event-stream',
    },
    body: JSON.stringify(aimagicxRequestBody),
  });

  if (!response.ok || !response.body) {
    const errorResponse = await response.json().catch(() => ({ error: { message: 'Failed to parse error response' } }));
    const errorMessage = (errorResponse as any).error?.message || 'Stream request failed';
    throw new Error(errorMessage);
  }

  // Forward the SSE stream from aimagicx to the client
  // node-fetch returns a Node.js PassThrough stream, not a Web ReadableStream
  const readableStream = response.body;
  let buffer = '';

  try {
    for await (const chunk of readableStream) {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim() === '') continue;

        if (line.startsWith('data: ')) {
          const data = line.slice(6);

          if (data === '[DONE]') {
            res.write('data: [DONE]\n\n');
            break;
          }

          try {
            const parsed = JSON.parse(data);

            // Convert aimagicx streaming format to OpenAI streaming format
            const openAIChunk = {
              id: parsed.id || `chatcmpl-${Date.now()}`,
              object: 'chat.completion.chunk',
              created: parsed.created || Math.floor(Date.now() / 1000),
              model: aimagicxRequestBody.model,
              choices: [
                {
                  index: 0,
                  delta: parsed.choices?.[0]?.delta || { content: parsed.choices?.[0]?.delta?.content || '' },
                  finish_reason: parsed.choices?.[0]?.finish_reason || null,
                },
              ],
              ...(parsed.usage && { usage: parsed.usage }),
            };

            res.write(`data: ${JSON.stringify(openAIChunk)}\n\n`);
          } catch (e) {
            console.error('Error parsing SSE data:', e);
            // Continue with next line
          }
        }
      }
    }
  } finally {
    res.end();
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`OpenAI to aimagicx proxy server is running on port ${PORT}`);
});