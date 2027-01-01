SELECT id, "trainId", "departureDate", status
FROM schedules
WHERE "departureDate" >= CURRENT_DATE
ORDER BY "departureDate" ASC;
