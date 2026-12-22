const net = require("net");

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

let store = new Map();

// Uncomment the code below to pass the first stage
const server = net.createServer((connection) => {
  // Handle connection
  connection.on("data", (data) => {
    const message = data.toString();

    const arr = message.split("\r\n");

    const command = arr[2].toUpperCase();

    if (command === "PING") {
      connection.write("+PONG\r\n");
    } else if (command === "ECHO") {
      const argument = arr[4];
      const length = Buffer.byteLength(argument);

      connection.write(`$${length}\r\n${argument}\r\n`);
    } else if (command === "SET") {
      const key = arr[4];
      const value = arr[6];
      store.set(key, value);

      connection.write(`+OK\r\n`);
    } else if (command === "GET") {
      const key = arr[4];
      if (store.has(key)) {
        const value = store.get(key);
        connection.write(`$${Buffer.byteLength(value)}\r\n${value}\r\n`);
      } else {
        connection.write(`$-1\r\n`);
      }
    }
  });
});

server.listen(6379, "127.0.0.1");
