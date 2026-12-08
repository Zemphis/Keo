// The Turnstile frame on the sign-in page (see captchaFrame.ts). Usually invisible: Turnstile only shows a checkbox when
// it isn't sure.
import { useEffect, useMemo, useState } from 'react';
import { captchaFrameUrl, readCaptchaMessage } from './captchaFrame';

interface Props {
  /** The current token, or null when there's none (not yet solved, expired, or failed). */
  onToken: (token: string | null) => void;
  onError: (message: string) => void;
}

export function Captcha({ onToken, onError }: Props) {
  const [height, setHeight] = useState(0);
  const src = useMemo(
    () => captchaFrameUrl(location.origin, document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'),
    [],
  );

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const msg = readCaptchaMessage(e.origin, e.data);
      if (!msg) return;
      if (msg.type === 'size') setHeight(msg.height);
      else if (msg.type === 'token') onToken(msg.token);
      else {
        onToken(null);
        if (msg.type === 'error')
          onError(`The sign-in check failed (${msg.code || 'unknown error'}). Reload and try again.`);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onToken, onError]);

  return (
    <iframe
      src={src}
      title="Sign-in check"
      data-testid="captcha"
      style={{ border: 0, width: '100%', height, display: 'block', colorScheme: 'normal' }}
      sandbox="allow-scripts allow-same-origin allow-popups"
    />
  );
}
