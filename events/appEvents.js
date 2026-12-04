const EventEmitter = require('events');

/**
 * Custom EventEmitter for event-driven platform operations.
 * Demonstrates decoupled logging and auditing of key user/system events.
 */
class AppEventEmitter extends EventEmitter {}

const appEvents = new AppEventEmitter();

// Keep the latest 50 events in memory so admins can inspect recent activity via API.
const MAX_EVENT_LOGS = 50;
const recentEvents = [];

function recordEvent(eventName, details) {
  const entry = {
    event: eventName,
    details,
    timestamp: new Date().toISOString(),
  };

  recentEvents.unshift(entry);
  if (recentEvents.length > MAX_EVENT_LOGS) {
    recentEvents.pop();
  }

  console.log(`[EVENT] ${entry.timestamp} | ${eventName} |`, JSON.stringify(details));
}

// Register listeners for application events
appEvents.on('user:registered', (data) => {
  recordEvent('user:registered', {
    userId: data.userId,
    username: data.username,
    email: data.email,
    role: data.role,
  });
});

appEvents.on('user:login', (data) => {
  recordEvent('user:login', {
    userId: data.userId,
    email: data.email,
    role: data.role,
  });
});

appEvents.on('note:created', (data) => {
  recordEvent('note:created', {
    noteId: data.noteId,
    userId: data.userId,
    title: data.title,
  });
});

appEvents.on('note:updated', (data) => {
  recordEvent('note:updated', {
    noteId: data.noteId,
    userId: data.userId,
    title: data.title,
  });
});

appEvents.on('note:deleted', (data) => {
  recordEvent('note:deleted', {
    noteId: data.noteId,
    userId: data.userId,
  });
});

appEvents.on('chat:message', (data) => {
  recordEvent('chat:message', {
    room: data.room,
    senderName: data.senderName,
    userId: data.userId,
  });
});

appEvents.on('access:denied', (data) => {
  recordEvent('access:denied', {
    reason: data.reason,
    path: data.path,
    userId: data.userId || 'anonymous',
  });
});

/**
 * Returns a copy of recent recorded events (used by Admin event log endpoint).
 */
function getRecentEvents() {
  return [...recentEvents];
}

module.exports = {
  appEvents,
  getRecentEvents,
};
