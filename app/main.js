const net = require("net");

const { RESP, parseRequest } = require("./resp.js");
const { executeCommand } = require("./commands.js");

const HOST = "127.0.0.1";
const PORT = 6379;

console.log("Logs from your program will appear here!");

const server = net.createServer((connection) => {
  let buffer = Buffer.alloc(0);

  connection.on("data", (data) => {
    buffer = Buffer.concat([buffer, data]);

    while (buffer.length > 0) {
      let request;

      try {
        request = parseRequest(buffer);
      } catch (error) {
        connection.end(RESP.error("ERR Protocol error"));

        return;
      }

      // Wait for the remaining bytes
      if (request === null) {
        break;
      }

      const { command, args, bytesConsumed } = request;
      console.log(`Command: ${command}`);

      // Remove the processed request
      buffer = buffer.subarray(bytesConsumed);

      try {
        const response = executeCommand(command, args);

        connection.write(response);
      } catch (error) {
        console.error("Command execution error:", error);

        connection.write(RESP.error("ERR internal server error"));
      }
    }
  });

  connection.on("error", (error) => {
    console.error("Connection error:", error.message);
  });
});

server.on("error", (error) => {
  console.error("Server error:", error.message);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Redis server listening on ${HOST}:${PORT}`);
});
