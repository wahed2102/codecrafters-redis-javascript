const { getEntry, deleteEntry } = require("./store");

const waitingClients = [];

function popAvailable(keys) {
  for (const key of keys) {
    const entry = getEntry(key);

    if (!entry) {
      continue;
    }

    if (entry.type !== "list") {
      return { wrongType: true };
    }

    if (entry.value.length > 0) {
      const value = entry.value.shift();

      if (entry.value.length === 0) {
        deleteEntry(key);
      }

      return { key, value };
    }
  }

  return null;
}

function waitForElement(keys, timeout, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(null);
      return;
    }

    const waiter = {
      keys,
      resolve,
      timer: null,
      signal,
      onAbort: null,
    };

    waitingClients.push(waiter);

    waiter.onAbort = () => {
      finishWaiting(waiter, null);
    };

    signal?.addEventListener("abort", waiter.onAbort, {
      once: true,
    });

    if (timeout > 0) {
      waiter.timer = setTimeout(() => {
        finishWaiting(waiter, null);
      }, timeout * 1000);
    }
  });
}

function finishWaiting(waiter, result) {
  const index = waitingClients.indexOf(waiter);

  if (index === -1) {
    return;
  }

  waitingClients.splice(index, 1);

  clearTimeout(waiter.timer);

  waiter.signal?.removeEventListener("abort", waiter.onAbort);

  waiter.resolve(result);
}

function notifyWaitingClients() {
  for (const waiter of [...waitingClients]) {
    const result = popAvailable(waiter.keys);

    if (result !== null) {
      finishWaiting(waiter, result);
    }
  }
}

module.exports = {
  popAvailable,
  waitForElement,
  notifyWaitingClients,
};
