function closeHttpServer(server, logger, graceMs = 10_000) {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    server.close(done);

    // Let in-flight requests finish, but evict idle keep-alive sockets now.
    if (typeof server.closeIdleConnections === "function") {
      server.closeIdleConnections();
    }

    const forceTimer = setTimeout(() => {
      if (settled) return;
      logger.warn(
        `HTTP server still had open connections after ${graceMs}ms — forcing close`,
      );
      if (typeof server.closeAllConnections === "function") {
        server.closeAllConnections();
      }
      done();
    }, graceMs);

    if (typeof forceTimer.unref === "function") forceTimer.unref();
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Step 0 of every shutdown: make /readyz return 503, then give the load balancer
 * time to notice. The LB only probes every few seconds; if we closed the server
 * immediately, requests it already routed to us during that window would hit a
 * closed door and the user would get a 502.
 *
 * @param {() => void} markShuttingDown  flips the flag that /readyz reads
 * @param {number}     delayMs           ~ the LB health-check interval
 */
function readinessDrainStep(markShuttingDown, delayMs) {
  return {
    name: "stop advertising readiness",
    fn: async () => {
      markShuttingDown();
      if (delayMs > 0) await sleep(delayMs);
    },
  };
}

/**
 * @param {object}   opts
 * @param {object}   opts.logger
 * @param {Array<{name: string, fn: Function}>} opts.steps  run in order
 * @param {number}  [opts.timeoutMs]  hard deadline before force-exit
 */
function installGracefulShutdown({ logger, steps, timeoutMs = 30_000 }) {
  let shuttingDown = false;

  const shutdown = async (signal) => {
    if (shuttingDown) {
      // Second signal: the operator is asking us to stop waiting.
      logger.warn(`Received ${signal} during shutdown — exiting immediately`);
      process.exit(1);
    }
    shuttingDown = true;

    logger.info(`Received ${signal}, shutting down gracefully...`);

    const forceExit = setTimeout(() => {
      logger.error(`Graceful shutdown exceeded ${timeoutMs}ms — forcing exit`);
      process.exit(1);
    }, timeoutMs);
    if (typeof forceExit.unref === "function") forceExit.unref();

    for (const { name, fn } of steps) {
      try {
        await fn();
        logger.info(`Shutdown step complete: ${name}`);
      } catch (error) {
        // Never let one failed step strand the others — especially the
        // consumer drain, which is the one that prevents message loss.
        logger.error(`Shutdown step failed: ${name}`, { err: error });
      }
    }

    clearTimeout(forceExit);
    logger.info("Shutdown complete");
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  return { shutdown, isShuttingDown: () => shuttingDown };
}

module.exports = {
  installGracefulShutdown,
  closeHttpServer,
  readinessDrainStep,
  sleep,
};
