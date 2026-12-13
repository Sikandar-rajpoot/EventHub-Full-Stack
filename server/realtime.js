const { WebSocket, WebSocketServer } = require('ws');
const { Event } = require('./models');
const { isId } = require('./validation');

function attachRealtime({ server, origins, resolveUser }) {
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const send = (socket, message) => {
    if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 65536) socket.send(JSON.stringify(message));
  };
  function upgrade(request, socket, head) {
    if (request.url !== '/ws' || !origins.includes(request.headers.origin)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    sockets.handleUpgrade(request, socket, head, client => sockets.emit('connection', client));
  }
  server.on('upgrade', upgrade);

  sockets.on('connection', socket => {
    socket.alive = true;
    socket.on('pong', () => { socket.alive = true; });
    socket.on('error', () => socket.terminate());
    let receiving = false;
    socket.on('message', async bytes => {
      if (receiving || socket.subscription) return socket.close(1008, 'One subscription per connection');
      receiving = true;
      try {
        const message = JSON.parse(bytes.toString());
        if (message?.type !== 'subscribe') throw new Error('Invalid subscription');
        if (message.staff === true) {
          const user = await resolveUser(message.token);
          if (!['organizer', 'admin'].includes(user?.role)) throw new Error('Staff access required');
          socket.subscription = { userId: String(user._id), admin: user.role === 'admin' };
        } else if (message.catalog === true) {
          socket.subscription = { catalog: true };
        } else {
          if (!isId(message.eventId) || !await Event.exists({ _id: message.eventId, status: 'published' })) throw new Error('Event unavailable');
          socket.subscription = { eventId: message.eventId.toLowerCase() };
        }
        send(socket, { type: 'subscribed' });
      } catch {
        socket.close(1008, 'Subscription refused');
      } finally {
        receiving = false;
      }
    });
  });
  const heartbeat = setInterval(() => {
    for (const socket of sockets.clients) {
      if (!socket.alive || !socket.subscription) socket.terminate();
      else {
        socket.alive = false;
        socket.ping();
      }
    }
  }, 30000);
  heartbeat.unref();

  return {
    publish(event, action, wasPublished = false) {
      for (const socket of sockets.clients) {
        const subscription = socket.subscription;
        if (!subscription) continue;
        if (subscription.admin || subscription.userId === String(event.organizer)) {
          send(socket, { type: 'staff-changed', eventId: event.id, action });
        } else if (subscription.catalog && (event.status === 'published' || wasPublished)) {
          send(socket, { type: 'catalog-changed', eventId: event.id, action });
        } else if (subscription.eventId === event.id && (event.status === 'published' || wasPublished) && action !== 'checked-in') {
          send(socket, { type: 'event-changed', eventId: event.id, action });
          if (event.status !== 'published' || action === 'deleted') socket.close(1000, 'Event unpublished');
        }
      }
    },
    close() {
      clearInterval(heartbeat);
      server.off('upgrade', upgrade);
      for (const socket of sockets.clients) socket.terminate();
      sockets.close();
    }
  };
}

module.exports = { attachRealtime };
