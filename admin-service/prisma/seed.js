require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

const prisma = require("../src/config/prisma");

const main = async () => {
  try {
    await prisma.$transaction(async (tx) => {
      // 1. Create or reuse stations

      const stationData = [
        {
          name: "Jabalpur",
          code: "JBP",
          city: "Jabalpur",
          state: "Madhya Pradesh",
        },
        {
          name: "Madan Mahal",
          code: "MML",
          city: "Jabalpur",
          state: "Madhya Pradesh",
        },
        {
          name: "Rani Kamlapati",
          code: "RKMP",
          city: "Bhopal",
          state: "Madhya Pradesh",
        },
        {
          name: "Bhopal",
          code: "BPL",
          city: "Bhopal",
          state: "Madhya Pradesh",
        },
        { name: "Agra", code: "AGC", city: "Agra", state: "Uttar Pradesh" },
        {
          name: "Mathura",
          code: "MTJ",
          city: "Mathura",
          state: "Uttar Pradesh",
        },
        {
          name: "Hazrat Nizamuddin",
          code: "NZM",
          city: "Delhi",
          state: "Delhi",
        },
        { name: "Damoh", code: "DMO", city: "Damoh", state: "Madhya Pradesh" },
        { name: "Saugor", code: "SGO", city: "Sagar", state: "Madhya Pradesh" },
        {
          name: "Gwalior",
          code: "GWL",
          city: "Gwalior",
          state: "Madhya Pradesh",
        },
      ];

      const stations = {};

      for (const station of stationData) {
        stations[station.code] = await tx.station.upsert({
          where: { code: station.code },
          update: station,
          create: station,
        });
      }

      // 2. Define trains and routes

      const trains = [
        {
          trainNumber: "99001",
          trainName: "Shridham Express",
          coachName: "AC",
          totalSeats: 6,
          route: ["JBP", "MML", "RKMP", "BPL", "AGC", "MTJ", "NZM"],
        },
        {
          trainNumber: "99002",
          trainName: "HZ NZM SF Express",
          coachName: "AC",
          totalSeats: 6,
          route: ["JBP", "DMO", "SGO", "GWL", "AGC", "MTJ", "NZM"],
        },
      ];

      // 3. Insert trains and related data

      for (const trainData of trains) {
        const { route, ...trainFields } = trainData;

        const train = await tx.train.upsert({
          where: { trainNumber: trainFields.trainNumber },
          update: trainFields,
          create: trainFields,
        });

        // 4. Create or reuse route

        const trainRoute = await tx.route.upsert({
          where: { trainId: train.id },
          update: {},
          create: { trainId: train.id },
        });

        // 5. Replace route stations

        await tx.routeStation.deleteMany({
          where: { routeId: trainRoute.id },
        });

        await tx.routeStation.createMany({
          data: route.map((stationCode, index) => ({
            routeId: trainRoute.id,
            stationId: stations[stationCode].id,
            sequenceNumber: index + 1,
          })),
        });

        // 6. Create seats

        const seatTypes = [
          "LOWER",
          "MIDDLE",
          "UPPER",
          "SIDE_LOWER",
          "SIDE_UPPER",
          "LOWER",
        ];

        await tx.seat.createMany({
          data: seatTypes.map((seatType, index) => ({
            trainId: train.id,
            seatNumber: index + 1,
            seatType,
            price: 1000 + index * 100,
          })),
          skipDuplicates: true,
        });

        // 7. Create schedule

        await tx.schedule.upsert({
          where: {
            trainId_departureDate: {
              trainId: train.id,
              departureDate: new Date("2026-12-25T00:00:00.000Z"),
            },
          },
          update: { status: "ACTIVE" },
          create: {
            trainId: train.id,
            departureDate: new Date("2026-12-25T00:00:00.000Z"),
            status: "ACTIVE",
          },
        });
      }
    });

    console.log("==================================");
    console.log("Sample trains inserted successfully!");
    console.log("99001 - Shridham Express");
    console.log("99002 - HZ NZM SF Express");
    console.log("10 stations created/reused");
    console.log("14 route stations created");
    console.log("12 seats created/reused");
    console.log("2 schedules created/reused");
    console.log("==================================");
  } catch (error) {
    console.error("Seed Error:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

main();
