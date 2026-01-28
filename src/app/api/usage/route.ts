import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { join } from 'path';

interface SessionStats {
  totalTokens: number;
  totalCost: number;
  messagesSent: number;
  activeTime: string;
  model: string;
  lastSession: string;
}

const USAGE_FILE = join(process.cwd(), 'public', 'usage.json');

export async function GET(req: NextRequest) {
  try {
    // Read usage from the JSON file (updated by cron/script)
    const data = await readFile(USAGE_FILE, 'utf-8');
    const usage: SessionStats = JSON.parse(data);
    
    return NextResponse.json(usage);
  } catch (error) {
    console.error('Error reading usage file:', error);
    
    // Return fallback data
    return NextResponse.json({
      totalTokens: 36387,
      totalCost: 0.0185,
      messagesSent: 90,
      activeTime: '2h 45m',
      model: 'kimi-k2.5',
      lastSession: new Date().toISOString(),
    });
  }
}