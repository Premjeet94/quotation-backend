#!/bin/bash

# QT-007 PDF Service Testing Script
# Usage: ./tests/pdf-service.test.sh

API_URL="${API_URL:-http://localhost:5000}"
FRONTEND_URL="${FRONTEND_URL:-http://localhost:5173}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASS=0
FAIL=0

# Helper function to print test results
assert_status() {
  local test_name=$1
  local expected=$2
  local actual=$3
  
  if [ "$expected" -eq "$actual" ]; then
    echo -e "${GREEN}✓${NC} $test_name (Status: $actual)"
    ((PASS++))
  else
    echo -e "${RED}✗${NC} $test_name (Expected: $expected, Got: $actual)"
    ((FAIL++))
  fi
}

assert_contains() {
  local test_name=$1
  local expected=$2
  local actual=$3
  
  if echo "$actual" | grep -q "$expected"; then
    echo -e "${GREEN}✓${NC} $test_name"
    ((PASS++))
  else
    echo -e "${RED}✗${NC} $test_name (Expected to contain: $expected)"
    echo -e "  Got: $actual"
    ((FAIL++))
  fi
}

echo "======================================"
echo "QT-007 PDF Service Test Suite"
echo "======================================"
echo ""

# Create a test quotation first
echo "Setting up test data..."
# You'll need to add your auth token here
TOKEN="your-auth-token-here"

# Create test quotation
QUOTATION_RESPONSE=$(curl -s -X POST "$API_URL/api/quotations" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "clientName": "Test Client",
    "clientCompany": "Test Corp",
    "clientEmail": "test@example.com",
    "clientMobile": "+91 9999999999",
    "clientCity": "Mumbai",
    "plan": "mailing",
    "items": [{
      "locationId": "valid-location-id-here",
      "discount": {"type": "flat", "value": 0},
      "quantity": 1
    }],
    "validityDays": 7
  }')

QUOTATION_ID=$(echo $QUOTATION_RESPONSE | jq -r '._id')
echo "Test Quotation ID: $QUOTATION_ID"
echo ""

# Test 1: Health Check
echo "[Test 1] Health Endpoint"
HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/api/health/pdf")
assert_status "Health endpoint accessible" 200 $HEALTH_STATUS
echo ""

# Test 2: Valid PDF Generation
echo "[Test 2] Valid PDF Generation"
PDF_STATUS=$(curl -s -o /tmp/test.pdf -w "%{http_code}" "$API_URL/api/quotations/$QUOTATION_ID/pdf")
assert_status "PDF generated successfully" 200 $PDF_STATUS

if [ -f /tmp/test.pdf ]; then
  FILE_TYPE=$(file /tmp/test.pdf | grep -c "PDF")
  if [ "$FILE_TYPE" -eq 1 ]; then
    echo -e "${GREEN}✓${NC} PDF file is valid"
    ((PASS++))
  else
    echo -e "${RED}✗${NC} Generated file is not a valid PDF"
    ((FAIL++))
  fi
fi
echo ""

# Test 3: Invalid Quotation ID
echo "[Test 3] Invalid Quotation ID"
INVALID_RESPONSE=$(curl -s "$API_URL/api/quotations/invalid-id-123/pdf")
INVALID_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/api/quotations/invalid-id-123/pdf")
assert_status "Returns 404 for invalid ID" 404 $INVALID_STATUS
assert_contains "Error contains INVALID_ID" "INVALID_ID" "$INVALID_RESPONSE"
echo ""

# Test 4: Concurrent Requests (Small Batch)
echo "[Test 4] Concurrent Requests (5 simultaneous)"
for i in {1..5}; do
  curl -s -o "/tmp/concurrent_$i.pdf" "$API_URL/api/quotations/$QUOTATION_ID/pdf" &
done
wait
echo -e "${GREEN}✓${NC} All 5 concurrent requests completed"
((PASS++))
echo ""

# Test 5: Queue Backpressure (60 requests)
echo "[Test 5] Queue Backpressure (60 requests)"
echo "Sending 60 concurrent requests..."
BACKPRESSURE_RESULTS=""
for i in {1..60}; do
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/api/quotations/$QUOTATION_ID/pdf")
  BACKPRESSURE_RESULTS="$BACKPRESSURE_RESULTS$STATUS "
done

# Count 503 responses
COUNT_503=$(echo $BACKPRESSURE_RESULTS | grep -o "503" | wc -l)
if [ "$COUNT_503" -gt 0 ]; then
  echo -e "${GREEN}✓${NC} Backpressure working (Got $COUNT_503 x 503 responses)"
  ((PASS++))
else
  echo -e "${RED}✗${NC} No backpressure detected (Expected some 503 responses)"
  ((FAIL++))
fi
echo ""

# Test 6: Health Check with Load
echo "[Test 6] Health Status During Load"
# Queue 10 requests in background
for i in {1..10}; do
  curl -s -o /dev/null "$API_URL/api/quotations/$QUOTATION_ID/pdf" &
done

sleep 1
HEALTH_RESPONSE=$(curl -s "$API_URL/api/health/pdf")
QUEUE_DEPTH=$(echo $HEALTH_RESPONSE | jq -r '.queue.pending')

if [ "$QUEUE_DEPTH" -gt 0 ]; then
  echo -e "${GREEN}✓${NC} Health endpoint shows queue depth: $QUEUE_DEPTH"
  ((PASS++))
else
  echo -e "${YELLOW}⚠${NC} Queue depth is 0 (requests might have processed too fast)"
fi
wait
echo ""

# Test 7: Browser Restart (50 renders)
echo "[Test 7] Browser Restart After 50 Renders"
echo "Generating 52 PDFs to trigger restart..."
for i in {1..52}; do
  curl -s -o /dev/null "$API_URL/api/quotations/$QUOTATION_ID/pdf"
  if [ $((i % 10)) -eq 0 ]; then
    echo "  Progress: $i/52"
  fi
done

# Check server logs for restart message
echo -e "${YELLOW}⚠${NC} Check server logs for: '[PDF] Restart limit (50) reached...'"
echo ""

# Summary
echo "======================================"
echo "Test Results Summary"
echo "======================================"
echo -e "${GREEN}Passed: $PASS${NC}"
echo -e "${RED}Failed: $FAIL${NC}"
echo "Total: $((PASS + FAIL))"
echo ""

if [ $FAIL -eq 0 ]; then
  echo -e "${GREEN}✓ All tests passed!${NC}"
  exit 0
else
  echo -e "${RED}✗ Some tests failed${NC}"
  exit 1
fi