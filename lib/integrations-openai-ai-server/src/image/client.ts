import { Buffer } from "node:buffer";

export const openai = null;

export async function generateImageBuffer(): Promise<Buffer> {
  throw new Error("OpenAI not configured");
}

export async function editImages(): Promise<Buffer> {
  throw new Error("OpenAI not configured");
}
