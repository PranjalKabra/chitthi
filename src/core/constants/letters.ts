/*
Instead of copy-pasting the LANGUAGES array across /enter, /box/compose, 
Sarvam APIs, one file holds supported languages, envelope stickers, and delivery options. 
Adding a new sticker or language later is a 1-line edit.
*/

export const SUPPORTED_LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "Hindi (हिन्दी)" },
  { code: "mr-IN", label: "Marathi (मराठी)" },
  { code: "bn-IN", label: "Bengali (বাংলা)" },
  { code: "ta-IN", label: "Tamil (தமிழ்)" },
  { code: "te-IN", label: "Telugu (తెలుగు)" },
  { code: "gu-IN", label: "Gujarati (ગુજરાતી)" },
  { code: "kn-IN", label: "Kannada (ಕನ್ನಡ)" },
  { code: "ml-IN", label: "Malayalam (മലയാളം)" },
  { code: "pa-IN", label: "Punjabi (ਪੰਜਾਬੀ)" },
] as const;

export const STICKER_OPTIONS = [
  { id: "flower", label: "Marigold", emoji: "🌼" },
  { id: "chai", label: "Evening Chai", emoji: "☕" },
  { id: "grandma-child", label: "Dadi & Child", emoji: "👵" },
  { id: "heart", label: "With Love", emoji: "🤎" },
  { id: "home", label: "Ghar", emoji: "🏡" },
  { id: "diya", label: "Blessings", emoji: "🪔" },
  { id: "moon", label: "Good Night", emoji: "🌙" },
  { id: "book", label: "All The Best", emoji: "📖" },
] as const;

export type StickerId = (typeof STICKER_OPTIONS)[number]["id"];