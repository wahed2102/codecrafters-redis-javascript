const MAX_UINT64 = (1n << 64n) - 1n;

function parseStreamId(id) {
  if (!/^\d+-\d+$/.test(id)) {
    return null;
  }

  const [ms, seq] = id.split("-").map(BigInt);

  if (ms > MAX_UINT64 || seq > MAX_UINT64) {
    return null;
  }

  return { ms, seq };
}

function compareStreamIds(first, second) {
  if (first.ms < second.ms) return -1;
  if (first.ms > second.ms) return 1;

  if (first.seq < second.seq) return -1;
  if (first.seq > second.seq) return 1;

  return 0;
}

// NEW FUNCTION
function generateAutomaticId(lastId = null) {
  const currentMs = BigInt(Date.now());

  // New stream or current timestamp is greater
  if (!lastId || currentMs > lastId.ms) {
    return {
      ms: currentMs,
      seq: currentMs === 0n ? 1n : 0n,
    };
  }

  // Same timestamp or system clock moved backwards
  if (lastId.seq < MAX_UINT64) {
    return {
      ms: lastId.ms,
      seq: lastId.seq + 1n,
    };
  }

  // Handle sequence overflow
  if (lastId.ms < MAX_UINT64) {
    return {
      ms: lastId.ms + 1n,
      seq: 0n,
    };
  }

  // Maximum possible stream ID reached
  return null;
}

function generateStreamId(id, lastId = null) {
  // NEW: Fully auto-generated ID
  if (id === "*") {
    return generateAutomaticId(lastId);
  }

  // Explicit ID: 1000-5
  if (!id.endsWith("-*")) {
    return parseStreamId(id);
  }

  // Partially auto-generated ID: 1000-*
  const msPart = id.slice(0, -2);

  if (!/^\d+$/.test(msPart)) {
    return null;
  }

  const ms = BigInt(msPart);

  if (ms > MAX_UINT64) {
    return null;
  }

  let seq = 0n;

  if (lastId && ms === lastId.ms) {
    seq = lastId.seq + 1n;
  } else if (ms === 0n) {
    seq = 1n;
  }

  if (seq > MAX_UINT64) {
    return null;
  }

  return { ms, seq };
}

module.exports = {
  parseStreamId,
  compareStreamIds,
  generateStreamId,
};
