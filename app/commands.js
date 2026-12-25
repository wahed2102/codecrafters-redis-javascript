const { RESP } = require("./resp.js");
const { getEntry, setEntry } = require("./store.js");

function wrongArity(command) {
  return RESP.error(
    `ERR wrong number of arguments for '${command.toLowerCase()}' command`,
  );
}

function wrongType() {
  return RESP.error(
    "WRONGTYPE Operation against a key holding the wrong kind of value",
  );
}

function parseInteger(value) {
  const text = value.toString();

  if (!/^-?\d+$/.test(text)) {
    return null;
  }

  const number = Number(text);

  return Number.isSafeInteger(number) ? number : null;
}

function ping(args) {
  if (args.length === 0) {
    return RESP.simpleString("PONG");
  }

  if (args.length === 1) {
    return RESP.bulkString(args[0]);
  }

  return wrongArity("PING");
}

function echo(args) {
  if (args.length !== 1) {
    return wrongArity("ECHO");
  }

  return RESP.bulkString(args[0]);
}

function set(args) {
  if (args.length < 2) {
    return wrongArity("SET");
  }

  const [key, value, expiryType, expiryDuration] = args;

  let expiresAt = null;

  if (args.length > 2) {
    if (args.length !== 4) {
      return RESP.error("ERR syntax error");
    }

    const type = expiryType.toString().toUpperCase();

    if (type !== "EX" && type !== "PX") {
      return RESP.error("ERR syntax error");
    }

    const duration = parseInteger(expiryDuration);

    if (duration === null || duration <= 0) {
      return RESP.error("ERR invalid expire time in 'set' command");
    }

    const milliseconds = type === "EX" ? duration * 1000 : duration;

    expiresAt = Date.now() + milliseconds;

    if (!Number.isSafeInteger(expiresAt)) {
      return RESP.error("ERR invalid expire time in 'set' command");
    }
  }

  setEntry(key, "string", Buffer.from(value), expiresAt);

  return RESP.simpleString("OK");
}

function get(args) {
  if (args.length !== 1) {
    return wrongArity("GET");
  }

  const [key] = args;

  const entry = getEntry(key);

  if (!entry) {
    return RESP.bulkString(null);
  }

  if (entry.type !== "string") {
    return wrongType();
  }

  return RESP.bulkString(entry.value);
}

function rpush(args) {
  if (args.length < 2) {
    return wrongArity("RPUSH");
  }

  const [key, ...values] = args;

  let entry = getEntry(key);

  if (!entry) {
    setEntry(key, "list", []);

    entry = getEntry(key);
  }

  if (entry.type !== "list") {
    return wrongType();
  }

  for (const value of values) {
    entry.value.push(Buffer.from(value));
  }

  return RESP.integer(entry.value.length);
}

function lpush(args) {
  if (args.length < 2) {
    return wrongArity("LPUSH");
  }

  const [key, ...values] = args;

  let entry = getEntry(key);

  // Create a new list if the key does not exist
  if (!entry) {
    setEntry(key, "list", []);

    entry = getEntry(key);
  }

  // Ensure the key contains a list
  if (entry.type !== "list") {
    return wrongType();
  }

  // Insert each element at the beginning
  for (const value of values) {
    entry.value.unshift(Buffer.from(value));
  }

  // Return the updated length of the list
  return RESP.integer(entry.value.length);
}

function lrange(args) {
  if (args.length !== 3) {
    return wrongArity("LRANGE");
  }

  const [key, startArg, endArg] = args;

  let start = parseInteger(startArg);
  let end = parseInteger(endArg);

  if (start === null || end === null) {
    return RESP.error("ERR value is not an integer or out of range");
  }

  const entry = getEntry(key);

  if (!entry) {
    return RESP.array([]);
  }

  if (entry.type !== "list") {
    return wrongType();
  }

  const list = entry.value;
  const length = list.length;

  // Normalize negative indices
  if (start < 0) {
    start = length + start;
  }

  if (end < 0) {
    end = length + end;
  }

  // Clamp indices
  start = Math.max(0, start);
  end = Math.min(length - 1, end);

  if (start > end || start >= length) {
    return RESP.array([]);
  }

  return RESP.array(list.slice(start, end + 1));
}

function llen(args) {
  if (args.length < 1) {
    return wrongArity("LLEN");
  }

  const [key] = args;

  const entry = getEntry(key);

  if (!entry) {
    return RESP.integer(0);
  }

  if (entry.type !== "list") {
    return wrongType();
  }

  const list = entry.value;
  const length = list.length;

  return RESP.integer(length);
}

function lpop(args) {
  if (args.length < 1) {
    return wrongArity("LPOP");
  }

  let [key, number_of_elements] = args;

  number_of_elements = number_of_elements ?? 1;

  const entry = getEntry(key);

  if (!entry || entry.length === 0) {
    return RESP.bulkString(null);
  }

  if (entry.type !== "list") {
    return wrongType();
  }

  const list = entry.value;
  const length = list.length;
  const arr_values = [];

  for (let i = 0; i < length && i < number_of_elements; i++) {
    arr_values.push(list.shift());
  }

  return number_of_elements === 1
    ? RESP.bulkString(arr_values)
    : RESP.array(arr_values);
}

const commands = new Map([
  ["PING", ping],
  ["ECHO", echo],
  ["SET", set],
  ["GET", get],
  ["RPUSH", rpush],
  ["LPUSH", lpush],
  ["LRANGE", lrange],
  ["LLEN", llen],
  ["LPOP", lpop],
]);

function executeCommand(command, args) {
  const handler = commands.get(command);

  if (!handler) {
    return RESP.error("ERR unknown command");
  }

  return handler(args);
}

module.exports = {
  executeCommand,
};
