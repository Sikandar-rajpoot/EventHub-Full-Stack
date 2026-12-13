export function subscribeToChanges(apiUrl, subscription, onChange, onStatus) {
  const url = new URL('/ws', apiUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  let active = true;
  let socket;
  let timer;
  let dropTimer;
  let attempts = 0;
  let subscribed = false;

  function connect() {
    if (!active) return;
    socket = new WebSocket(url);
    dropTimer = setTimeout(() => socket.close(), 10000);
    socket.onopen = () => socket.send(JSON.stringify({ type: 'subscribe', ...subscription }));
    socket.onmessage = event => {
      if (!active) return;
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.type === 'subscribed') {
        clearTimeout(dropTimer);
        attempts = 0;
        onStatus('live');
        onChange(subscribed ? 'resubscribed' : 'initial-subscription');
        subscribed = true;
      } else if (['event-changed', 'staff-changed', 'catalog-changed'].includes(message.type)) onChange();
    };
    socket.onerror = () => socket.close();
    socket.onclose = event => {
      clearTimeout(dropTimer);
      if (!active) return;
      onStatus('offline');
      if (event.code !== 1008) {
        timer = setTimeout(connect, Math.min(15000, 500 * 2 ** Math.min(attempts++, 5)));
      }
    };
  }

  connect();
  return () => {
    active = false;
    clearTimeout(timer);
    clearTimeout(dropTimer);
    socket.close();
  };
}
