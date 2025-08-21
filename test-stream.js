import fetch from 'node-fetch';

// Test the streaming functionality
async function testStreaming() {
  const baseUrl = 'http://localhost:3000';
  const validApiKey = 'sk-your-api-key-1'; // Use one of the keys from .env

  console.log('Testing streaming functionality...\n');

  // Test streaming request
  console.log('1. Testing streaming request:');
  try {
    const response = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${validApiKey}`,
        'Accept': 'text/event-stream'
      },
      body: JSON.stringify({
        model: '4o-mini',
        messages: [{ role: 'user', content: 'Hello, tell me a short story' }],
        stream: true
      })
    });

    if (!response.ok) {
      console.log('   Status:', response.status);
      const error = await response.text();
      console.log('   Error:', error);
      return;
    }

    console.log('   Status:', response.status);
    console.log('   Content-Type:', response.headers.get('content-type'));

    // Read the stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let chunkCount = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim() === '') continue;

        if (line.startsWith('data: ')) {
          const data = line.slice(6);

          if (data === '[DONE]') {
            console.log('   Received [DONE] signal');
            break;
          }

          try {
            const parsed = JSON.parse(data);
            chunkCount++;

            if (parsed.choices && parsed.choices[0] && parsed.choices[0].delta) {
              const content = parsed.choices[0].delta.content;
              if (content) {
                process.stdout.write(content);
              }
            }
          } catch (e) {
            console.log('   Error parsing chunk:', e.message);
          }
        }
      }
    }

    console.log(`\n   Received ${chunkCount} chunks`);
    reader.releaseLock();

  } catch (error) {
    console.log('   Error:', error.message);
    if (error.message.includes('AIMAGICX_API_KEY is not set')) {
      console.log('   Note: This is expected if AIMAGICX_API_KEY is not configured');
    }
  }
}

// Test non-streaming request for comparison
async function testNonStreaming() {
  const baseUrl = 'http://localhost:3000';
  const validApiKey = 'sk-your-api-key-1';

  console.log('\n2. Testing non-streaming request for comparison:');
  try {
    const response = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${validApiKey}`
      },
      body: JSON.stringify({
        model: '4o-mini',
        messages: [{ role: 'user', content: 'Hello' }],
        stream: false
      })
    });

    const result = await response.json();
    console.log('   Status:', response.status);
    console.log('   Response length:', result.choices[0].message.content.length);
    console.log('   Content:', result.choices[0].message.content.substring(0, 100) + '...');

  } catch (error) {
    console.log('   Error:', error.message);
  }
}

async function main() {
  await testStreaming();
  await testNonStreaming();
}

main().catch(console.error);