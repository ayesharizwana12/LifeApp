const MAIL = process.env.TEST_MAILPIT_URL ?? 'http://127.0.0.1:54324';

/** Reads the newest code sent to an address from the local mail catcher. */
export async function codeFor(email: string, subject: string, tries = 50): Promise<string> {
  for (let i = 0; i < tries; i++) {
    const list = (await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${email}" subject:"${subject}"`)}`)).json()) as { messages: { ID: string }[] };
    if (list.messages[0]) {
      const { Text } = (await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json()) as { Text: string };
      const code = /\b\d{6}\b/.exec(Text)?.[0];
      if (code) return code;
    }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error(`No email with a code reached ${email}`);
}
