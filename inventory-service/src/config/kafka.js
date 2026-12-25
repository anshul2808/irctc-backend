const { Kafka, logLevel } = require("kafkajs");
const logger = require("./logger");
const { config } = require(".");

const kafka = new Kafka({
  clientId: config.KAFKA_CLIENT_ID,
  brokers: config.KAFKA_BROKER_LIST,
  logLevel: logLevel.ERROR,
  retry: {
    initialRetryTime: 300,
    retries: 8,
    maxRetryTime: 30000,
  },
});

// Producer
const producer = kafka.producer({
  allowAutoTopicCreation: true,
  transactionTimeout: 30000,
  idempotent: true,
  maxInFlightRequests: 5,
  retry: {
    retries: 5,
  },
});

let isProducerConnected = false;

// Track producer connection state
producer.on(producer.events.DISCONNECT, () => {
  isProducerConnected = false;
});

producer.on(producer.events.CONNECT, () => {
  isProducerConnected = true;
});

const isProducerReady = () => isProducerConnected;

const connectProducer = async () => {
  if (!isProducerConnected) {
    await producer.connect();
    isProducerConnected = true;
    logger.info("Kafka producer connected");
  }
};

const disconnectProducer = async () => {
  if (isProducerConnected) {
    await producer.disconnect();
    isProducerConnected = false;
    logger.info("Kafka producer disconnected");
  }
};

// Consumer
const consumer = kafka.consumer({
  groupId: "inventory-service-group",
  sessionTimeout: 30000,
  heartbeatInterval: 3000,
});

let isConsumerConnected = false;

consumer.on(consumer.events.CONNECT, () => {
  isConsumerConnected = true;
});

consumer.on(consumer.events.DISCONNECT, () => {
  isConsumerConnected = false;
});

const disconnectConsumer = async () => {
  if (isConsumerConnected) {
    await consumer.disconnect();
    isConsumerConnected = false;
    logger.info("Kafka consumer disconnected");
  }
};

// IMPORTANT: Export everything required by other files
module.exports = {
  kafka,
  producer,
  consumer,
  connectProducer,
  disconnectProducer,
  disconnectConsumer,
  isProducerReady,
};
