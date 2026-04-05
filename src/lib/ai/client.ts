import OpenAI from "openai";

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function normalizeBaseUrl(endpoint: string): string {
  return endpoint.endsWith("/") ? endpoint : `${endpoint}/`;
}

export function getAiRuntimeConfig() {
  const endpoint = normalizeBaseUrl(requiredEnv("AZURE_FOUNDRY_OPENAI_ENDPOINT"));
  const apiKey = requiredEnv("AZURE_FOUNDRY_OPENAI_API_KEY");
  const deployment = requiredEnv("AZURE_FOUNDRY_OPENAI_DEPLOYMENT");

  return {
    endpoint,
    apiKey,
    deployment,
  };
}

export function createAiClient() {
  const { endpoint, apiKey } = getAiRuntimeConfig();

  return new OpenAI({
    apiKey,
    baseURL: endpoint,
  });
}
