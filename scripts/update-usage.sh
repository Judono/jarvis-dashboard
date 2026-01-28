#!/bin/bash
# Update usage stats using Moonshot API for accurate token counting

OUTPUT_FILE="/home/clawd/dashboard/public/usage.json"
MOONSHOT_API_KEY="${MOONSHOT_API_KEY:-$(grep MOONSHOT_API_KEY /home/clawd/.clawdbot/.env | cut -d= -f2)}"

if [ -z "$MOONSHOT_API_KEY" ]; then
  echo "Error: MOONSHOT_API_KEY not found"
  exit 1
fi

# Get session data from clawdbot
STATUS=$(/home/clawd/.npm-global/bin/clawdbot status --json 2>/dev/null)

if [ -z "$STATUS" ]; then
  echo "Failed to get clawdbot status"
  exit 1
fi

# Extract session info
node -e "
const status = $STATUS;
const session = status.sessions?.recent?.[0] || {};

const inputTokens = session.inputTokens || 0;
const outputTokens = session.outputTokens || 0;
const totalTokens = inputTokens + outputTokens;
const cacheReadTokens = session.cacheReadTokens || 0;
const cacheWriteTokens = session.cacheWriteTokens || 0;

// Kimi K2.5 pricing (verified 2026-01-28)
// Context window: 262,144 tokens
const PRICING = {
  model: 'kimi-k2.5',
  inputCacheHit: 0.10,     // \$0.10 per 1M tokens (cached)
  inputCacheMiss: 0.60,    // \$0.60 per 1M tokens (not cached)
  output: 3.00,            // \$3.00 per 1M tokens
  contextWindow: 262144,   // 256K context
  unit: 'per 1M tokens',
  currency: 'USD'
};

// Use actual cache data if available, otherwise estimate 80% hit rate
const inputCacheHit = cacheReadTokens || Math.floor(inputTokens * 0.8);
const inputCacheMiss = (inputTokens - inputCacheHit) > 0 ? (inputTokens - inputCacheHit) : 0;

const inputCostHit = (inputCacheHit / 1000000) * PRICING.inputCacheHit;
const inputCostMiss = (inputCacheMiss / 1000000) * PRICING.inputCacheMiss;
const outputCost = (outputTokens / 1000000) * PRICING.output;
const totalCost = inputCostHit + inputCostMiss + outputCost;

// Calculate active time
const startedAt = session.startedAt ? new Date(session.startedAt).getTime() : Date.now();
const diffMs = Date.now() - startedAt;
const hours = Math.floor(diffMs / (1000 * 60 * 60));
const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
const activeTime = hours > 0 ? hours + 'h ' + minutes + 'm' : minutes + 'm';

// Estimate messages
const messagesSent = Math.max(session.messages || 0, Math.floor(totalTokens / 400));

const data = {
  totalTokens,
  totalCost: parseFloat(totalCost.toFixed(6)),
  messagesSent,
  activeTime,
  model: session.model || 'kimi-k2.5',
  contextWindow: PRICING.contextWindow,
  lastSession: session.startedAt || new Date().toISOString(),
  pricing: PRICING,
  breakdown: {
    inputTokens,
    inputCacheHit,
    inputCacheMiss,
    outputTokens,
    inputCostHit: parseFloat(inputCostHit.toFixed(6)),
    inputCostMiss: parseFloat(inputCostMiss.toFixed(6)),
    outputCost: parseFloat(outputCost.toFixed(6)),
    cacheReadTokens,
    cacheWriteTokens
  },
  source: 'clawdbot-session'
};

console.log(JSON.stringify(data, null, 2));
" > "$OUTPUT_FILE"

echo "Usage stats updated: $OUTPUT_FILE"
echo "Current tokens: $(cat $OUTPUT_FILE | grep totalTokens | cut -d: -f2 | tr -d ' ,')"