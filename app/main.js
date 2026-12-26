const net = require("net");

const { RESP, parseRequest } = require("./resp");
const { executeCommand } = require("./commands");

const HOST = "127.0.0.1";
const PORT = 6379;

const server = net.createServer((connection) => {
  let buffer = Buffer.alloc(0);
  let processing = false;

  const controller = new AbortController();

  async function processBuffer() {
    if (processing) {
      return;
    }

    processing = true;

    try {
      while (
        buffer.length > 0 &&
        !connection.destroyed &&
        !controller.signal.aborted
      ) {
        let request;

        try {
          request = parseRequest(buffer);
        } catch (error) {
          connection.end(RESP.error("ERR Protocol error"));

          return;
        }

        if (request === null) {
          break;
        }

        const { command, args, bytesConsumed } = request;

        buffer = buffer.subarray(bytesConsumed);

        try {
          const response = await executeCommand(command, args, {
            signal: controller.signal,
          });

          if (!connection.destroyed && !controller.signal.aborted) {
            connection.write(response);
          }
        } catch (error) {
          console.error("Command execution error:", error);

          if (!connection.destroyed) {
            connection.write(RESP.error("ERR internal server error"));
          }
        }
      }
    } finally {
      processing = false;
    }
  }

  connection.on("data", (data) => {
    buffer = Buffer.concat([buffer, data]);

    processBuffer();
  });

  connection.on("close", () => {
    controller.abort();
  });

  connection.on("error", (error) => {
    console.error("Connection error:", error.message);

    controller.abort();
  });
});

server.on("error", (error) => {
  console.error("Server error:", error.message);

  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Redis server listening on ${HOST}:${PORT}`);
});
