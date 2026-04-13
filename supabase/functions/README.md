# Supabase Edge Functions

This directory contains Supabase Edge Functions for the TutorConnect Platform.

## Available Functions

### 1. ai-research-assistant
AI-powered research assistant using OpenAI GPT-4 or Google Gemini.

**Endpoint:** `https://YOUR_PROJECT_REF.supabase.co/functions/v1/ai-research-assistant`

**Request:**
```json
{
  "message": "What is machine learning?",
  "conversationHistory": [
    { "role": "user", "content": "Previous message" },
    { "role": "assistant", "content": "Previous response" }
  ]
}
```

**Response:**
```json
{
  "message": "Machine learning is...",
  "timestamp": "2024-01-15T10:00:00Z"
}
```

## Setup Instructions

### Prerequisites
1. Install Supabase CLI:
   ```bash
   npm install -g supabase
   ```

2. Login to Supabase:
   ```bash
   supabase login
   ```

3. Link your project:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```

### Deploying Functions

1. **Set Environment Variables:**
   ```bash
   # For OpenAI
   supabase secrets set OPENAI_API_KEY=sk-...
   
   # OR for Google Gemini
   supabase secrets set GEMINI_API_KEY=...
   ```

2. **Deploy a Function:**
   ```bash
   supabase functions deploy ai-research-assistant
   ```

3. **View Logs:**
   ```bash
   supabase functions logs ai-research-assistant
   ```

### Testing Functions Locally

1. **Start Local Development:**
   ```bash
   supabase start
   supabase functions serve ai-research-assistant
   ```

2. **Test with curl:**
   ```bash
   curl -i --location --request POST 'http://localhost:54321/functions/v1/ai-research-assistant' \
     --header 'Authorization: Bearer YOUR_ANON_KEY' \
     --header 'Content-Type: application/json' \
     --data '{"message":"Hello AI!"}'
   ```

## Integration with React Native App

Update `app/components/ChatWidget.tsx`:

```typescript
import { supabase } from '../lib/supabase';

async function sendMessage(message: string) {
  const { data, error } = await supabase.functions.invoke('ai-research-assistant', {
    body: { 
      message,
      conversationHistory: chatHistory 
    }
  });
  
  if (error) {
    console.error('AI Error:', error);
    return;
  }
  
  return data.message;
}
```

## Cost Considerations

### OpenAI GPT-4
- Input: $0.03 per 1K tokens
- Output: $0.06 per 1K tokens
- Average conversation: ~$0.05-0.10

### Google Gemini Pro
- Free tier: 60 requests per minute
- Paid: $0.001 per 1K tokens
- Much cheaper than OpenAI

### Recommendations
- Start with Gemini for cost-effectiveness
- Implement rate limiting (already done in app)
- Cache common responses
- Set monthly budget alerts

## Security

- Never commit API keys to git
- Use Supabase secrets for all sensitive data
- Implement Row Level Security (RLS) on Supabase tables
- Add authentication checks in Edge Functions

## Monitoring

View function metrics in Supabase Dashboard:
1. Go to Edge Functions section
2. Select your function
3. View invocations, errors, and response times

## Troubleshooting

**Function not responding:**
- Check logs: `supabase functions logs ai-research-assistant`
- Verify secrets are set: `supabase secrets list`
- Test locally first

**CORS errors:**
- Ensure corsHeaders are included in response
- Check OPTIONS request handling

**Timeout errors:**
- Increase function timeout in Supabase dashboard
- Optimize AI prompts for faster responses

## Additional Resources

- [Supabase Edge Functions Docs](https://supabase.com/docs/guides/functions)
- [OpenAI API Docs](https://platform.openai.com/docs)
- [Google Gemini API Docs](https://ai.google.dev/docs)
