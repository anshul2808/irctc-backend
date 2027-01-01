SELECT
    t.id,
    t."trainNumber",
    t."trainName",
    t."coachName",
    t."totalSeats",
    (SELECT COUNT(*) FROM routes r WHERE r."trainId" = t.id) AS route_count,
    (SELECT COUNT(*) FROM seats s WHERE s."trainId" = t.id) AS seat_count
FROM trains t;
