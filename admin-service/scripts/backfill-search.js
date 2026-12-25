require("dotenv").config();

const { Client } = require("@elastic/elasticsearch");
const prisma = require("../src/config/prisma");

const elasticsearch = new Client({
  node: process.env.ELASTICSEARCH_URL || "http://localhost:9200",
});

const STATION_INDEX = "stations";
const TRAIN_INDEX = "trains";

// 1. Backfill all stations from PostgreSQL
async function backfillStations() {
  console.log("\nFetching stations from PostgreSQL...");

  const stations = await prisma.station.findMany();

  const operations = [];

  for (const station of stations) {
    operations.push(
      {
        index: {
          _index: STATION_INDEX,
          _id: station.id,
        },
      },
      {
        stationId: station.id,
        name: station.name,
        code: station.code,
        city: station.city,
        suggest: {
          input: [station.name, station.code, station.city].filter(Boolean),
          weight: 10,
        },
      },
    );
  }

  if (operations.length > 0) {
    const result = await elasticsearch.bulk({
      refresh: true,
      operations,
    });

    if (result.errors) {
      console.error("Station indexing errors:");
      console.error(result.items.filter((item) => item.index?.error));
      throw new Error("Some stations could not be indexed.");
    }
  }

  console.log(`Successfully indexed ${stations.length} stations.`);
}

// 2. Backfill trains, seats and route stations
async function backfillTrains() {
  console.log("\nFetching trains and related data from PostgreSQL...");

  const trains = await prisma.train.findMany({
    include: {
      seats: true,
      route: {
        include: {
          routeStations: {
            include: {
              station: true,
            },
            orderBy: {
              sequenceNumber: "asc",
            },
          },
        },
      },
    },
  });

  const operations = [];

  for (const train of trains) {
    const routeStations = train.route?.routeStations || [];

    const seatSummary = {
      total: train.seats.length,
      LOWER: 0,
      MIDDLE: 0,
      UPPER: 0,
      SIDE_LOWER: 0,
      SIDE_UPPER: 0,
    };

    for (const seat of train.seats) {
      seatSummary[seat.seatType]++;
    }

    const trainDocument = {
      trainId: train.id,
      trainNumber: train.trainNumber,
      trainName: train.trainName,

      route: routeStations.map((routeStation) => ({
        stationId: routeStation.station.id,
        stationName: routeStation.station.name,
        stationCode: routeStation.station.code,
        sequenceNumber: routeStation.sequenceNumber,
        arrivalTime: routeStation.arrivalTime,
        departureTime: routeStation.departureTime,
        distanceFromOrigin: routeStation.distanceFromOrigin,
      })),

      // Schedule availability will be indexed separately.
      schedules: [],

      seatSummary,
    };

    operations.push(
      {
        index: {
          _index: TRAIN_INDEX,
          _id: train.id,
        },
      },
      trainDocument,
    );
  }

  if (operations.length > 0) {
    const result = await elasticsearch.bulk({
      refresh: true,
      operations,
    });

    if (result.errors) {
      console.error("Train indexing errors:");
      console.error(result.items.filter((item) => item.index?.error));
      throw new Error("Some trains could not be indexed.");
    }
  }

  console.log(`Successfully indexed ${trains.length} trains.`);
}

// 3. Main function
async function backfillSearchData() {
  try {
    console.log("Starting PostgreSQL → Elasticsearch backfill...");

    const stationsIndexExists = await elasticsearch.indices.exists({
      index: STATION_INDEX,
    });

    const trainsIndexExists = await elasticsearch.indices.exists({
      index: TRAIN_INDEX,
    });

    if (!stationsIndexExists || !trainsIndexExists) {
      throw new Error(
        "Elasticsearch indices are missing. Start Search Service first.",
      );
    }

    await backfillStations();
    await backfillTrains();

    console.log("\nBackfill completed successfully!");
  } catch (error) {
    console.error("\nBackfill failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
    await elasticsearch.close();
  }
}

backfillSearchData();
