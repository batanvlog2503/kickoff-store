import { createServer } from 'node:net';
import { FAKE_MAIL_PORT } from './helpers.js';

export interface IFakeMail {
  to: string;
  text: string; // cả thư, đã giải mã nên đọc được tiếng Việt
}

// Máy chủ mail giả: nhận thư rồi giữ lại cho test đọc, không gửi đi đâu
export async function startFakeMailServer() {
  const mails: IFakeMail[] = [];

  const server = createServer((socket) => {
    let buffer = '';
    let to = '';
    let isReadingMail = false;
    socket.on('error', () => undefined);
    socket.write('220 fake\r\n');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('latin1');

      while (true) {
        // Thư kết thúc bằng một dòng chỉ có dấu chấm, còn lệnh thì mỗi lệnh một dòng
        const mark = isReadingMail ? '\r\n.\r\n' : '\r\n';
        const end = buffer.indexOf(mark);
        if (end < 0) return;
        const part = buffer.slice(0, end);
        buffer = buffer.slice(end + mark.length);

        if (isReadingMail) {
          mails.push({ to, text: decodeMail(part) });
          isReadingMail = false;
          socket.write('250 ok\r\n');
        } else if (part.startsWith('EHLO')) {
          socket.write('250-fake\r\n250 AUTH PLAIN\r\n');
        } else if (part.startsWith('AUTH')) {
          socket.write('235 ok\r\n');
        } else if (part.startsWith('RCPT')) {
          to = part.match(/<(.+)>/)?.[1] ?? '';
          socket.write('250 ok\r\n');
        } else if (part === 'DATA') {
          isReadingMail = true;
          socket.write('354 go\r\n');
        } else if (part === 'QUIT') {
          socket.end('221 bye\r\n');
        } else {
          socket.write('250 ok\r\n');
        }
      }
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(FAKE_MAIL_PORT, '127.0.0.1', resolve),
  );

  return {
    mails,
    stop: () => server.close(),
    // Thư đi qua hàng đợi nên tới chậm hơn API một chút
    async waitFor(to: string, words: string): Promise<IFakeMail> {
      for (let i = 0; i < 50; i++) {
        const mail = mails.find(
          (item) => item.to === to && item.text.includes(words),
        );
        if (mail) return mail;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      throw new Error(`Không có thư "${words}" gửi tới ${to}`);
    },
  };
}

// Thư tiếng Việt được mã hóa thành base64 hoặc quoted-printable (=C3=A1)
function decodeMail(raw: string): string {
  const split = raw.indexOf('\r\n\r\n');
  const headers = raw.slice(0, split);
  const body = raw.slice(split + 4);
  if (/transfer-encoding: base64/i.test(headers)) {
    return Buffer.from(body, 'base64').toString('utf8');
  }
  const bytes = body
    .replace(/=\r\n/g, '')
    .replace(/=([0-9A-F]{2})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
  return Buffer.from(bytes, 'latin1').toString('utf8');
}
