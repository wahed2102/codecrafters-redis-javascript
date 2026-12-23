const store = new Map();

function normalizeKey(key) {
  return Buffer.from(key).toString("hex");
}

function getEntry(key) {
  const normalizedKey = normalizeKey(key);

  const entry = store.get(normalizedKey);

  if (!entry) {
    return null;
  }

  const hasExpired = entry.expiresAt !== null && Date.now() >= entry.expiresAt;

  if (hasExpired) {
    store.delete(normalizedKey);
    return null;
  }

  return entry;
}

function setEntry(key, type, value, expiresAt = null) {
  store.set(normalizeKey(key), {
    type,
    value,
    expiresAt,
  });
}

function deleteEntry(key) {
  return store.delete(normalizeKey(key));
}

module.exports = {
  getEntry,
  setEntry,
  deleteEntry,
};
