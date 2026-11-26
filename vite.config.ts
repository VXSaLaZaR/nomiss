import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

function loginCodeRoute(env: Record<string, string>): Plugin {
  const serve = (middlewares: { use: (path: string, handler: (req: { method?: string; on: (event: string, cb: (chunk?: Buffer) => void) => void }, res: { statusCode: number; setHeader: (name: string, value: string) => void; end: (body: string) => void }) => void) => void }) => {
    middlewares.use('/api/login-code', (req, res) => {
      const secret = (env.LOGIN_CODE_SECRET || '').trim();
      const provided = String((req as { headers?: Record<string, string | string[] | undefined> }).headers?.['x-mail-secret'] || '');
      if (!secret || provided !== secret) {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        res.end('{"ok":false}');
        return;
      }
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.end('');
        return;
      }
      const chunks: Buffer[] = [];
      req.on('data', (chunk) => {
        if (chunk) chunks.push(chunk);
      });
      req.on('end', () => {
        void (async () => {
          try {
            const payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) as { email?: string; code?: string };
            const email = payload.email?.trim() ?? '';
            const code = payload.code?.trim() ?? '';
            if (!email || !/^\d{6}$/.test(code)) {
              res.statusCode = 400;
              res.end('{"ok":false}');
              return;
            }
            const sent = await sendLoginCode(env, email, code);
            res.statusCode = sent ? 202 : 503;
            res.setHeader('Content-Type', 'application/json');
            res.end(sent ? '{"ok":true}' : '{"ok":false}');
          } catch {
            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json');
            res.end('{"ok":false}');
          }
        })();
      });
    });
  };
  return {
    name: 'login-code-route',
    configureServer(server) {
      serve(server.middlewares);
    },
    configurePreviewServer(server) {
      serve(server.middlewares);
    },
  };
}

async function sendLoginCode(env: Record<string, string>, email: string, code: string): Promise<boolean> {
  const serviceId = (env.EMAILJS_SERVICE_ID || env.VITE_EMAILJS_SERVICE_ID || '').trim();
  const templateId = (env.EMAILJS_TEMPLATE_ID || env.VITE_EMAILJS_TEMPLATE_ID || '').trim();
  const publicKey = (env.EMAILJS_PUBLIC_KEY || env.VITE_EMAILJS_PUBLIC_KEY || '').trim();
  if (serviceId && templateId && publicKey) {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: (env.EMAILJS_PRIVATE_KEY || '').trim() || undefined,
        template_params: {
          to_email: email,
          code,
        },
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('EmailJS login code send failed', response.status, detail);
      return false;
    }
    return true;
  }

  const resendKey = (env.RESEND_API_KEY || '').trim();
  if (!resendKey) return false;
  const from = (env.RESEND_FROM || 'Nomiss <onboarding@resend.dev>').trim();
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Nomiss güvenlik kodu',
      text: `Giriş güvenlik kodunuz: ${code}. Bu kod 5 dakika geçerlidir ve tek kullanımlıktır.`,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('Resend login code send failed', response.status, detail);
    return false;
  }
  return true;
}

function firebaseMessagingConfig(env: Record<string, string>): Plugin {
  const body = JSON.stringify({
    apiKey: env.VITE_FIREBASE_API_KEY ?? '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: env.VITE_FIREBASE_PROJECT_ID ?? '',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: env.VITE_FIREBASE_APP_ID ?? '',
  });
  const serve = (middlewares: { use: (path: string, handler: (req: unknown, res: { setHeader: (name: string, value: string) => void; end: (body: string) => void }) => void) => void }) => {
    middlewares.use('/firebase-messaging-config.json', (_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(body);
    });
  };
  return {
    name: 'firebase-messaging-config',
    configureServer(server) {
      serve(server.middlewares);
    },
    configurePreviewServer(server) {
      serve(server.middlewares);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'firebase-messaging-config.json', source: body });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  base: './',
  plugins: [react(), firebaseMessagingConfig(env), loginCodeRoute(env)],
  server: {
    host: true,
    port: 5173,
    watch: {
      ignored: ['**/android/**', '**/ios/**'],
    },
  },
  preview: {
    host: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
};
});
