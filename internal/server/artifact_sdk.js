(() => {
  "use strict";

  const maxRetryDelay = 60_000;
  const collections = new Map();
  let stream = null;
  let retryDelay = 1_000;
  let retryTimer = 0;

  class LyraError extends Error {
    constructor(status, message) {
      super(message);
      this.name = "LyraError";
      this.status = status;
    }
  }

  async function request(method, path, body) {
    let response;
    try {
      response = await fetch("/_/db" + path, {
        method,
        headers: body && { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
    } catch (error) {
      throw new LyraError(0, "can't reach the server: " + error.message);
    }
    const text = await response.text();
    let answer;
    try {
      answer = JSON.parse(text);
    } catch {
      answer = { error: text.trim() };
    }
    if (!response.ok) {
      throw new LyraError(response.status, answer.error || "HTTP " + response.status);
    }
    return answer;
  }

  function snapshot(id, stored) {
    return Object.freeze({
      id,
      exists: Boolean(stored),
      revision: stored ? stored.revision : 0,
      createdAt: stored ? new Date(stored.created_at) : null,
      updatedAt: stored ? new Date(stored.updated_at) : null,
      data: () => (stored ? structuredClone(stored.data) : undefined),
      get: (field) => (stored ? structuredClone(stored.data[field]) : undefined),
    });
  }

  function readCollection(name) {
    return request("GET", "?collection=" + encodeURIComponent(name));
  }

  function notify(listener, documents) {
    const selected = listener.select(documents);
    const state = JSON.stringify(selected.map((stored) => [stored.id, stored.revision]));
    if (listener.state === state) {
      return;
    }
    listener.state = state;
    call(listener.next, listener.build(selected));
  }

  function call(callback, value) {
    try {
      callback(value);
    } catch (error) {
      reportError(error);
    }
  }

  async function refresh(name) {
    const collection = collections.get(name);
    if (!collection) {
      return;
    }
    if (collection.loading) {
      collection.again = true;
      return;
    }
    collection.loading = true;
    do {
      collection.again = false;
      try {
        const documents = await readCollection(name);
        collection.listeners.forEach((listener) => notify(listener, documents));
      } catch (error) {
        collection.listeners.forEach((listener) => {
          listener.state = null;
          call(listener.error, error);
        });
      }
    } while (collection.again);
    collection.loading = false;
  }

  function refreshAll() {
    for (const name of collections.keys()) {
      refresh(name);
    }
  }

  function disconnect() {
    clearTimeout(retryTimer);
    stream?.close();
    stream = null;
  }

  function connect() {
    disconnect();
    const opened = new EventSource("/_/events");
    stream = opened;
    opened.addEventListener("ready", () => {
      retryDelay = 1_000;
      refreshAll();
    });
    opened.addEventListener("change", (event) => JSON.parse(event.data).forEach(refresh));
    opened.addEventListener("error", () => {
      if (stream !== opened || opened.readyState !== EventSource.CLOSED) {
        return;
      }
      refreshAll();
      clearTimeout(retryTimer);
      retryTimer = setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, maxRetryDelay);
    });
  }

  function subscribe(name, select, build, next, error = (failure) => console.error(failure)) {
    const listener = { select, build, next, error, state: null };
    const collection = collections.get(name) || { listeners: new Set(), loading: false, again: false };
    collection.listeners.add(listener);
    collections.set(name, collection);
    if (!stream) {
      connect();
    } else {
      refresh(name);
    }
    return () => {
      collection.listeners.delete(listener);
      if (collection.listeners.size === 0 && collections.get(name) === collection) {
        collections.delete(name);
      }
      if (collections.size === 0) {
        disconnect();
      }
    };
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && collections.size > 0) {
      connect();
    }
  });

  const operators = {
    "==": (actual, value) => actual === value,
    "!=": (actual, value) => actual !== value,
    "<": (actual, value) => typeof actual === typeof value && actual < value,
    "<=": (actual, value) => typeof actual === typeof value && actual <= value,
    ">": (actual, value) => typeof actual === typeof value && actual > value,
    ">=": (actual, value) => typeof actual === typeof value && actual >= value,
    in: (actual, value) => value.includes(actual),
    "not-in": (actual, value) => !value.includes(actual),
    "array-contains": (actual, value) => Array.isArray(actual) && actual.includes(value),
  };

  function compare(left, right) {
    if (left === right) {
      return 0;
    }
    if (left === undefined || right === undefined) {
      return left === undefined ? 1 : -1;
    }
    if (typeof left !== typeof right) {
      return typeof left < typeof right ? -1 : 1;
    }
    return left < right ? -1 : Number(left > right);
  }

  function compareBy(orders, left, right) {
    for (const { field, descending } of orders) {
      const first = left.data[field];
      const second = right.data[field];
      const order = compare(first, second);
      if (order !== 0) {
        return descending && first !== undefined && second !== undefined ? -order : order;
      }
    }
    return 0;
  }

  function buildQuery(documents) {
    const docs = documents.map((stored) => snapshot(stored.id, stored));
    return Object.freeze({ docs, size: docs.length, empty: docs.length === 0 });
  }

  function query(name, { filters, orders, count }) {
    const select = (documents) =>
      documents
        .filter((stored) =>
          filters.every(
            ({ field, operator, value }) =>
              Object.hasOwn(stored.data, field) && operators[operator](stored.data[field], value),
          ),
        )
        .sort((left, right) => compareBy(orders, left, right))
        .slice(0, count);
    return {
      where(field, operator, value) {
        if (!Object.hasOwn(operators, operator)) {
          throw new TypeError("unknown operator " + operator);
        }
        if (["in", "not-in"].includes(operator) && !Array.isArray(value)) {
          throw new TypeError(operator + " needs an array");
        }
        return query(name, { filters: [...filters, { field, operator, value }], orders, count });
      },
      orderBy(field, direction = "asc") {
        return query(name, {
          filters,
          orders: [...orders, { field, descending: direction === "desc" }],
          count,
        });
      },
      limit: (most) => query(name, { filters, orders, count: most }),
      get: async () => buildQuery(select(await readCollection(name))),
      onSnapshot: (next, error) => subscribe(name, select, buildQuery, next, error),
    };
  }

  function checkName(name) {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(name)) {
      throw new TypeError("names have 1 to 128 letters, digits, - and _: " + name);
    }
  }

  function documentRef(name, id) {
    checkName(id);
    const path = "/" + name + "/" + id;
    const write = async (method, data, { revision } = {}) =>
      snapshot(id, await request(method, path, { data, revision }));
    return Object.freeze({
      id,
      async get() {
        try {
          return snapshot(id, await request("GET", path));
        } catch (error) {
          if (error.status === 404 && error.message === "document not found") {
            return snapshot(id);
          }
          throw error;
        }
      },
      set: (data, options) => write("PUT", data, options),
      update: (data, options) => write("PATCH", data, options),
      async delete() {
        await request("DELETE", path);
      },
      onSnapshot: (next, error) =>
        subscribe(
          name,
          (documents) => documents.filter((stored) => stored.id === id),
          ([stored]) => snapshot(id, stored),
          next,
          error,
        ),
    });
  }

  function newID() {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function collection(name) {
    checkName(name);
    return Object.freeze({
      ...query(name, { filters: [], orders: [] }),
      id: name,
      doc: (id = newID()) => documentRef(name, id),
      add: (data) => documentRef(name, newID()).set(data, { revision: 0 }),
    });
  }

  window.lyra = Object.freeze({ db: Object.freeze({ collection }) });
})();
