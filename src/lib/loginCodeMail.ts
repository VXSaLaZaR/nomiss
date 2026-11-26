import emailjs from '@emailjs/browser';

const RESET_TEMPLATE_ID = 'template_0njw4zi';
const RESET_CODE_TIME = '10 dakika';

function emailJsConfig() {
  const serviceId = (import.meta.env.VITE_EMAILJS_SERVICE_ID ?? '').trim();
  const templateId = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? '').trim();
  const publicKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY ?? '').trim();
  return { serviceId, templateId, publicKey };
}

async function sendTemplate(targetEmail: string, templateParams: Record<string, string>): Promise<void> {
  const { serviceId, templateId, publicKey } = emailJsConfig();
  if (!serviceId || !templateId || !publicKey) throw new Error('email_failed');
  try {
    await emailjs.send(serviceId, templateId, templateParams, publicKey);
  } catch {
    throw new Error('email_failed');
  }
}

export async function deliverLoginCode(targetEmail: string, code: string): Promise<void> {
  await sendTemplate(targetEmail, { to_email: targetEmail, code });
}

export async function deliverResetCode(targetEmail: string, resetCode: string): Promise<void> {
  const { serviceId, publicKey } = emailJsConfig();
  if (!serviceId || !publicKey || !/^\d{6}$/.test(resetCode)) throw new Error('email_failed');
  try {
    await emailjs.send(
      serviceId,
      RESET_TEMPLATE_ID,
      {
        to_email: targetEmail,
        email: targetEmail,
        resetCode,
        time: RESET_CODE_TIME,
      },
      publicKey,
    );
  } catch {
    throw new Error('email_failed');
  }
}
