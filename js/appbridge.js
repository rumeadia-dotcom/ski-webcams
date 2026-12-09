// iOS 앱(WKWebView)과 주고받는 메시지 다리. 앱 밖에서는 모든 호출이 아무 일도 하지 않는다.

export function createAppBridge({ env, win = globalThis.window } = {}) {
  const post = win?.webkit?.messageHandlers?.jj?.postMessage;
  const inApp = env?.inApp === 'jjapp' && typeof post === 'function';
  const handlers = new Map();

  function send(type, payload = {}) {
    if (!inApp) return;
    try {
      win.webkit.messageHandlers.jj.postMessage({ type, ...payload });
    } catch { /* 앱 쪽 오류로 화면이 멈추면 안 된다 */ }
  }

  function on(type, handler) {
    handlers.set(type, handler);
  }

  if (win) {
    win.__jjApp = {
      receive(message) {
        if (!message || typeof message !== 'object') return;
        const handler = handlers.get(message.type);
        if (typeof handler === 'function') handler(message);
      },
    };
  }

  return { inApp, send, on };
}
