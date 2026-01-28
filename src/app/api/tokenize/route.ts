import { NextRequest, NextResponse } from 'next/server';

const MOONSHOT_API_KEY = process.env.MOONSHOT_API_KEY || 
  'sk-wCmbzmpXMiwMT70uK7oS0wJSEWJdmRyGrdExWIQsSXm02pie';

interface TokenizeRequest {
  model: string;
  messages: Array<{ role: string; content: string }>;
}

interface TokenizeResponse {
  code: number;
  data: {
    token_count: number;
    character_count: number;
  };
  scode: string;
  status: boolean;
}

/**
 * POST /api/tokenize
 * Estimate token count using Moonshot API
 */
export async function POST(req: NextRequest) {
  try {
    const body: TokenizeRequest = await req.json();
    
    const response = await fetch('https://api.moonshot.ai/v1/tokenizers/estimate-token-count', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MOONSHOT_API_KEY}`,
      },
      body: JSON.stringify({
        model: body.model || 'kimi-k2.5',
        messages: body.messages,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json(
        { error: `Moonshot API error: ${response.status}`, details: error },
        { status: response.status }
      );
    }

    const data: TokenizeResponse = await response.json();
    
    return NextResponse.json({
      tokenCount: data.data.token_count,
      characterCount: data.data.character_count,
      model: body.model || 'kimi-k2.5',
    });
  } catch (error) {
    console.error('Tokenize error:', error);
    return NextResponse.json(
      { error: 'Failed to estimate tokens' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/tokenize?text=hello
 * Quick estimate using approximation (1 token ≈ 4 chars for English)
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const text = searchParams.get('text');
    
    if (!text) {
      return NextResponse.json(
        { error: 'text parameter required' },
        { status: 400 }
      );
    }

    // Rough approximation: 1 token ≈ 4 characters for English
    // This is a fallback when API is not available
    const charCount = text.length;
    const estimatedTokens = Math.ceil(charCount / 4);

    return NextResponse.json({
      tokenCount: estimatedTokens,
      characterCount: charCount,
      model: 'kimi-k2.5',
      method: 'approximation',
      note: 'Use POST for accurate Moonshot API count',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to estimate tokens' },
      { status: 500 }
    );
  }
}