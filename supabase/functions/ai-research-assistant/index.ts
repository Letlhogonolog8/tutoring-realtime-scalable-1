// Supabase Edge Function for AI Research Assistant
// Deploy with: supabase functions deploy ai-research-assistant

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ALLOWED_ORIGINS = [
  'https://tutoring-realtime-scalable-1.expo.app',
  'http://localhost:8081',
  'http://localhost:19006',
  'exp://localhost:8081',
];

function corsHeaders(origin: string | null) {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const headers = corsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers })
  }

  try {
    const { message, conversationHistory } = await req.json()

    // Option 1: OpenAI Integration
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful research assistant for TutorConnect Platform. Help users with research questions, thesis guidance, and academic support.'
          },
          ...(conversationHistory || []),
          { role: 'user', content: message }
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    })

    const data = await openaiResponse.json()
    const aiMessage = data.choices[0].message.content

    // Option 2: Google Gemini Integration (Alternative)
    // Uncomment to use Gemini instead of OpenAI
    /*
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${Deno.env.get('GEMINI_API_KEY')}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: message }]
          }]
        }),
      }
    )
    const geminiData = await geminiResponse.json()
    const aiMessage = geminiData.candidates[0].content.parts[0].text
    */

    return new Response(
      JSON.stringify({ 
        message: aiMessage,
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...headers, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...headers, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})

/* 
DEPLOYMENT INSTRUCTIONS:

1. Install Supabase CLI:
   npm install -g supabase

2. Login to Supabase:
   supabase login

3. Link your project:
   supabase link --project-ref YOUR_PROJECT_REF

4. Set environment variables:
   supabase secrets set OPENAI_API_KEY=your_openai_key
   OR
   supabase secrets set GEMINI_API_KEY=your_gemini_key

5. Deploy the function:
   supabase functions deploy ai-research-assistant

6. Test the function:
   curl -i --location --request POST 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/ai-research-assistant' \
     --header 'Authorization: Bearer YOUR_ANON_KEY' \
     --header 'Content-Type: application/json' \
     --data '{"message":"What is machine learning?"}'

7. Update ChatWidget.tsx to call this function:
   const response = await supabase.functions.invoke('ai-research-assistant', {
     body: { message: userMessage }
   })
*/
