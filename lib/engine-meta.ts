/** AI motorlarının görünen adı ve rozet rengi (sunucu ve istemci ortak). */
export const ENGINE_META: Record<string, { name: string; color: string }> = {
  openai: { name: "ChatGPT", color: "#10a37f" },
  anthropic: { name: "Claude", color: "#d97757" },
  google: { name: "Gemini", color: "#4285f4" },
  perplexity: { name: "Perplexity", color: "#20b8cd" },
  xai: { name: "Grok", color: "#0f172a" },
  deepseek: { name: "DeepSeek", color: "#4d6bfe" },
  meta: { name: "Meta AI", color: "#0866ff" },
  microsoft: { name: "Copilot", color: "#7b61ff" },
};
