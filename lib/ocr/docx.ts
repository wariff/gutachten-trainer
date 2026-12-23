import mammoth from "mammoth";

export async function docxZuText(buffer: Buffer): Promise<string> {
  const { value } = await mammoth.extractRawText({ buffer });
  return value.replace(/\n{3,}/g, "\n\n").trim();
}
