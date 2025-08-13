import dotenv from 'dotenv';

dotenv.config();

export const config = {
  apiId: Number(process.env.API_ID),
  apiHash: process.env.API_HASH!,
  phoneNumber: process.env.PHONE_NUMBER!,
  openRouterKey: process.env.OPENROUTER_API_KEY!,
  stringSession: process.env.STRING_SESSION || "", // <- Добавили
};