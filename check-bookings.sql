SELECT id, status, "scheduleId", "userId", "idempotencyKey"
FROM bookings
ORDER BY "createdAt" DESC
LIMIT 5;
