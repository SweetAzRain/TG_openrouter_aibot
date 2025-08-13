import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions";
import { NewMessage } from "telegram/events";
import input from "input";
import { config } from "../config";
import { getAIResponse } from "../ai/openrouter";

const client = new TelegramClient(
  new StringSession(config.stringSession),
  config.apiId,
  config.apiHash,
  { connectionRetries: 5 }
);

export async function startTelegramClient() {
  await client.start({
    phoneNumber: config.phoneNumber,
    password: async () => await input.text("Введите 2FA пароль: "),
    phoneCode: async () => await input.text("Введите код из Telegram: "),
    onError: (err) => console.error(err),
  });

  console.log("✅ Telegram клиент успешно авторизован!");
  
  if (!config.stringSession) {
    console.log("Сохраните эту строку сессии в .env (STRING_SESSION):");
    console.log(client.session.save());
  }

client.addEventHandler(async (event) => {
  const message = event.message;
  if (message.out) return;

  const text = message.text;
  if (!text) return;

  const isPrivate = event.isPrivate;
  const isMentioned = event.message.mentioned;

  if (!isPrivate && !isMentioned) return;

  // Получаем отправителя
  const sender = await message.getSender();
  if (!sender) {
    console.warn("Не удалось получить отправителя сообщения");
    return;
  }

  console.log(`📩 Сообщение от ${sender.id}: ${text}`);

  // Убираем упоминание бота из текста
  let cleanText = text;
  if (isMentioned) {
    const me = await client.getMe();
    const username = me.username;
    if (username) {
      cleanText = text.replace(new RegExp(`@${username}`, "gi"), "").trim();
    }
  }

  const reply = await getAIResponse(cleanText);

  // Пытаемся отправить ответ — используем разные способы
  try {
    // Способ 1: через inputChat (предпочтительно для групп)
    if (event.inputChat) {
      await client.sendMessage(event.inputChat, { message: reply });
      return;
    }

    // Способ 2: через getChat()
    const chat = await event.getChat();
    if (chat) {
      await client.sendMessage(chat, { message: reply });
      return;
    }

    // Способ 3: fallback — отправляем в личку отправителю
    await client.sendMessage(sender, { message: reply });
    console.warn("Ответ отправлен в личные сообщения (чат недоступен)");
  } catch (error) {
    console.error("Ошибка при отправке сообщения:", error);
  }
}, new NewMessage({}));
}