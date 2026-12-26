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

module.exports = {
  parseStreamId,
  compareStreamIds,
};
