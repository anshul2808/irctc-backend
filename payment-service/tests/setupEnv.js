process.env.NODE_ENV = "test";
process.env.LOG_LEVEL = "error";
process.env.DATABASE_URL ??= "postgres://test:test@localhost:5432/test";
process.env.KAFKA_BROKERS ??= "localhost:9093";
process.env.ALLOWED_ORIGINS ??= "http://localhost:3000";
process.env.INTERNAL_SERVICE_KEY ??= "test-internal-key-123456";
process.env.PAYMENT_GATEWAY ??= "razorpay";
process.env.RAZORPAY_KEY_ID ??= "rzp_test_UIDLL4TEYZUbBA";
process.env.RAZORPAY_KEY_SECRET ??=
  "b565773ea29dc734f40ba0583dd99d17f5351945937b3f931a633e9ed6d48d8e";
process.env.RAZORPAY_WEBHOOK_SECRET ??=
  "e6dbb5337c5f850d0e40718f0a1437656e7de3959eb18797d5dce73a89f98dc2";
