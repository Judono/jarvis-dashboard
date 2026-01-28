#!/bin/bash
# Auto-log a task to the kanban board
# Usage: log-task.sh "action" "description" [project]

API_URL="http://localhost:3456/api/tasks/auto"

ACTION="${1:-working_on}"
DESCRIPTION="${2:-}"
PROJECT="${3:-}"

if [ -z "$DESCRIPTION" ]; then
  echo "Usage: log-task.sh <action> <description> [project]"
  echo "Actions: started, working_on, completed, fixed, deployed"
  exit 1
fi

# Detect if auto-complete
AUTO_COMPLETE="false"
if [ "$ACTION" == "completed" ] || [ "$ACTION" == "deployed" ] || [ "$ACTION" == "fixed" ]; then
  AUTO_COMPLETE="true"
fi

curl -s -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "{
    \"action\": \"$ACTION\",
    \"description\": \"$DESCRIPTION\",
    \"project\": \"$PROJECT\",
    \"autoComplete\": $AUTO_COMPLETE
  }" | python3 -m json.tool 2>/dev/null || echo "Task logged"

echo "✓ Logged: $DESCRIPTION"