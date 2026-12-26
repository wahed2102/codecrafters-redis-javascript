const RESP = {
  simpleString(value) {
    return `+${value}\r\n`;
  },

  bulkString(value) {
    if (value === null) {
      return "$-1\r\n";
    }

    const buffer = Buffer.isBuffer(value) ? value : Buffer.from(String(value));

    return Buffer.concat([
      Buffer.from(`$${buffer.length}\r\n`),
      buffer,
      Buffer.from("\r\n"),
    ]);
  },

  integer(value) {
    return `:${value}\r\n`;
  },

  array(values) {
    return Buffer.concat([
      Buffer.from(`*${values.length}\r\n`),
      ...values.map((value) => RESP.bulkString(value)),
    ]);
  },

  nullArray() {
    return "*-1\r\n";
  },

  error(message) {
    return `-${message}\r\n`;
  },
};

function parseRequest(buffer) {
  let offset = 0;

  function readLine() {
    const end = buffer.indexOf("\r\n", offset);

    if (end === -1) {
      return null;
    }

    const line = buffer.toString("utf8", offset, end);

    offset = end + 2;

    return line;
  }

  const header = readLine();

  if (header === null) {
    return null;
  }

  if (!/^\*[1-9]\d*$/.test(header)) {
    throw new Error("Expected RESP array");
  }

  const count = Number(header.slice(1));

  if (!Number.isSafeInteger(count)) {
    throw new Error("Invalid array length");
  }

  const parts = [];

  for (let i = 0; i < count; i++) {
    const lengthLine = readLine();

    if (lengthLine === null) {
      return null;
    }

    if (!/^\$\d+$/.test(lengthLine)) {
      throw new Error("Expected bulk string");
    }

    const length = Number(lengthLine.slice(1));

    if (!Number.isSafeInteger(length)) {
      throw new Error("Invalid bulk string length");
    }

    if (length > buffer.length - offset - 2) {
      return null;
    }

    const end = offset + length;

    if (buffer[end] !== 13 || buffer[end + 1] !== 10) {
      throw new Error("Invalid bulk string terminator");
    }

    parts.push(buffer.subarray(offset, end));

    offset = end + 2;
  }

  return {
    command: parts[0].toString().toUpperCase(),
    args: parts.slice(1),
    bytesConsumed: offset,
  };
}

module.exports = {
  RESP,
  parseRequest,
};
