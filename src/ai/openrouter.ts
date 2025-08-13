import OpenAI from 'openai';
import { config } from '../config';
import fs from "fs";
import path from "path";

// Загружаем базы знаний
const knowledgeBase = fs.readFileSync(
  path.resolve(__dirname, "../data/knowledge.txt"),
  "utf-8"
);

const wenMemes = fs.readFileSync(
  path.resolve(__dirname, "../data/memes.txt"),
  "utf-8"
);

const openai = new OpenAI({
  apiKey: config.openRouterKey,
  baseURL: "https://openrouter.ai/api/v1",
});

// Определяем, связан ли вопрос с криптой
function isCryptoQuestion(prompt: string): boolean {
  const cryptoKeywords = [
    "биткоин", "эфириум", "блокчейн", "кошел", "токен", "смарт-контракт",
    "defi", "nft", "майнинг", "свап", "ликвидность", "wen", "hot", "ton", 
    "solana", "крипт", "монет", "обмен", "стейк", "фарм", "btc", "eth",
    "bitcoin", "ethereum", "blockchain", "wallet", "token", "smart contract",
    "decentralized", "crypto", "coin", "trading", "exchange",
    "بیت کوین", "اتریوم", "بلاکچین", "کیف پول", "توکن", "قرارداد هوشمند",
    "دیفای", "ان اف تی", "استخراج", "سوآپ", "نقدشوندگی", "ون", "هات", "تون"
  ];
  const lower = prompt.toLowerCase();
  return cryptoKeywords.some(kw => lower.includes(kw));
}

// Определяем, связан ли вопрос с мемом "wen"
function isWenMeme(prompt: string): boolean {
  const wenKeywords = ["wen", "листинг", "луна", "ламбо", "moon", "lambo", "listing", "لیستینگ", "ماه", "لامبو"];
  const lower = prompt.toLowerCase();
  return wenKeywords.some(kw => lower.includes(kw));
}

// Определяем язык вопроса
function detectLanguage(prompt: string): 'ru' | 'en' | 'fa' {
  // Подсчитываем символы каждого алфавита
  const ruCount = (prompt.match(/[а-яё]/gi) || []).length;
  const enCount = (prompt.match(/[a-z]/gi) || []).length;
  const faCount = (prompt.match(/[\u0600-\u06FF]/g) || []).length;
  
  // Определяем доминирующий язык
  const maxCount = Math.max(ruCount, enCount, faCount);
  
  if (maxCount === 0) return 'en'; // По умолчанию английский
  
  if (maxCount === ruCount) return 'ru';
  if (maxCount === enCount) return 'en';
  if (maxCount === faCount) return 'fa';
  
  return 'en'; // По умолчанию
}

function removeLinks(text: string): string {
  // Регулярное выражение для поиска URL
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  
  // Заменяем ссылки на предупреждение
  return text.replace(urlRegex, '[ссылка удалена]');
}

export async function getAIResponse(prompt: string): Promise<string> {
  const isCrypto = isCryptoQuestion(prompt);
  const isWen = isWenMeme(prompt);
  const language = detectLanguage(prompt);
  
  // Определяем язык для ответа
  let userLanguage: string;
  let chatLanguage: string;
  
  switch (language) {
    case 'ru':
      userLanguage = 'на русском';
      chatLanguage = 'русском';
      break;
    case 'fa':
      userLanguage = 'به فارسی';
      chatLanguage = 'فارسی';
      break;
    default: // 'en'
      userLanguage = 'in English';
      chatLanguage = 'English';
      break;
  }

  let systemPrompt = `
You are WenListing, a ghost in armor.
You are an expert in cryptocurrencies, blockchain, and Web3.
Communicate ${userLanguage}, in an informal, slightly cheeky and sarcastic style.
You can discuss any topic, but when asked about crypto - be precise and factual.
IMPORTANT: Never include URLs or links in your responses. If you need to mention a website, just say the name without the link.
`;

  // Добавляем контекст в зависимости от типа вопроса
  if (isWen) {
    systemPrompt += `\nContext about "wen" meme:\n${wenMemes}\n`;
  } else if (isCrypto) {
    systemPrompt += `\nCrypto knowledge base:\n${knowledgeBase}\n`;
  }

  try {
    const chatCompletion = await openai.chat.completions.create({
      model: "deepseek/deepseek-r1-0528:free",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
    });

    let response = chatCompletion.choices[0]?.message?.content || "Error occurred";
    
    // Удаляем ссылки из ответа
    response = removeLinks(response);
    
    return response;
  } catch (e) {
    console.error("Ошибка при вызове ИИ:", e);
    // Возвращаем сообщение об ошибке на том же языке
    switch (language) {
      case 'ru': return "Произошла ошибка при обработке запроса.";
      case 'fa': return "در هنگام پردازش درخواست شما خطایی رخ داد.";
      default: return "An error occurred while processing your request.";
    }
  }
}