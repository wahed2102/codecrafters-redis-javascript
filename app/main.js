const net = require("net");

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

const store = new Map();
const list = {};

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

      let expiresAt = null;

      const expiryType = arr[8]?.toUpperCase();
      const expiryDuration = Number(arr[10]);

      if (expiryType === "EX") {
        expiresAt = Date.now() + expiryDuration * 1000;
      } else if (expiryType === "PX") {
        expiresAt = Date.now() + expiryDuration;
      }

      store.set(key, {
        value: value,
        expiresAt: expiresAt,
      });

      connection.write("+OK\r\n");
    } else if (command === "GET") {
      const key = arr[4];

      const entry = store.get(key);

      // Case 1: Key does not exist
      if (!entry) {
        connection.write("$-1\r\n");
        return;
      }

      // Case 2: Key has expired
      if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
        store.delete(key);

        connection.write("$-1\r\n");
        return;
      }

      // Case 3: Key exists and has not expired
      const value = entry.value;

      connection.write(`$${Buffer.byteLength(value)}\r\n${value}\r\n`);
    } else if (command === "RPUSH") {
      let list_key = arr[4];
      let list_value = arr[6];

      if (list.hasOwnProperty(list_key)) {
        list[list_key].length++;
        list[list_key]["arr"].push(list_value);
        connection.write(`:${list[list_key].length}\r\n`);
      } else {
        list[list_key] = {};
        list[list_key]["length"] = 1;
        list[list_key]["arr"] = [list_value];
        connection.write(`:1\r\n`);
      }
    }
  });
});

server.listen(6379, "127.0.0.1");
