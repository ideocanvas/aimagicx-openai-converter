import fetch from 'node-fetch';

// Test the API authentication
async function testAuth() {
  const baseUrl = 'http://localhost:3000';
  const validApiKey = 'sk-your-api-key-1'; // Use one of the keys from .env
  const invalidApiKey = 'sk-invalid-key';

  console.log('Testing API authentication...\n');

  // Test 1: No API key
  console.log('1. Testing without API key:');
  try {
    const response1 = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'test-model',
        messages: [{ role: 'user', content: 'Hello' }]
      })
    });
    const result1 = await response1.json();
    console.log('   Status:', response1.status);
    console.log('   Response:', JSON.stringify(result1, null, 2));
  } catch (error) {
    console.log('   Error:', error.message);
  }
  console.log('');

  // Test 2: Invalid API key
  console.log('2. Testing with invalid API key:');
  try {
    const response2 = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${invalidApiKey}`
      },
      body: JSON.stringify({
        model: 'test-model',
        messages: [{ role: 'user', content: 'Hello' }]
      })
    });
    const result2 = await response2.json();
    console.log('   Status:', response2.status);
    console.log('   Response:', JSON.stringify(result2, null, 2));
  } catch (error) {
    console.log('   Error:', error.message);
  }
  console.log('');

  // Test 3: Valid API key (this should work if server is running with proper AIMAGICX_API_KEY)
  console.log('3. Testing with valid API key:');
  try {
    const response3 = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${validApiKey}`
      },
      body: JSON.stringify({
        model: 'test-model',
        messages: [{ role: 'user', content: 'Hello' }]
      })
    });
    const result3 = await response3.json();
    console.log('   Status:', response3.status);
    console.log('   Response:', JSON.stringify(result3, null, 2));
  } catch (error) {
    console.log('   Error (expected if AIMAGICX_API_KEY is not set):', error.message);
  }
}

testAuth().catch(console.error);