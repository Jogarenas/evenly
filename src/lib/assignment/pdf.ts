import "server-only";
import { AppError } from "@/lib/http/errors";
import { MAX_SOURCE_CHARACTERS } from "./schemas";
export const MAX_PDF_BYTES = 4 * 1024 * 1024;
export const MAX_PDF_PAGES = 20;
export async function extractAssignmentPdf(file: File): Promise<string> {
  if (file.size > MAX_PDF_BYTES)
    throw new AppError(
      "INPUT_TOO_LARGE",
      "Choose a PDF no larger than 4 MB, or paste the assignment text.",
      413,
    );
  if (
    !file.size ||
    (file.type && file.type !== "application/pdf") ||
    !file.name.toLowerCase().endsWith(".pdf")
  )
    throw new AppError(
      "INVALID_PDF",
      "Choose a PDF file, or paste the assignment text.",
      415,
    );
  const data = new Uint8Array(await file.arrayBuffer());
  if (Buffer.from(data.subarray(0, 5)).toString() !== "%PDF-")
    throw new AppError(
      "INVALID_PDF",
      "This file is not a readable PDF. Try another file or paste the text.",
      422,
    );
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data, isEvalSupported: false });
  try {
    const info = await parser.getInfo();
    if (info.total > MAX_PDF_PAGES)
      throw new AppError(
        "INPUT_TOO_LARGE",
        "Choose a PDF with 20 pages or fewer, or paste only the relevant assignment text.",
        413,
      );
    const result = await parser.getText();
    const text = result.pages
      .map((page) => page.text)
      .join("\n\n")
      .trim();
    if (text.replace(/\s/g, "").length < 30)
      throw new AppError(
        "PDF_NEEDS_TEXT",
        "This PDF has too little selectable text. Scanned PDFs need OCR; paste the assignment text instead.",
        422,
      );
    if (text.length > MAX_SOURCE_CHARACTERS)
      throw new AppError(
        "INPUT_TOO_LARGE",
        "The PDF contains too much text. Paste only the relevant assignment instructions (up to 60,000 characters).",
        413,
      );
    return text;
  } catch (error) {
    if (error instanceof AppError) throw error;
    const name = error instanceof Error ? error.name : "";
    throw new AppError(
      "INVALID_PDF",
      name === "PasswordException"
        ? "Password-protected PDFs aren’t supported. Remove the password or paste the text."
        : "This PDF could not be read. Try another file or paste the assignment text.",
      422,
    );
  } finally {
    await parser.destroy().catch(() => {});
  }
}

export async function readAssignmentMultipart(
  request: Request,
): Promise<FormData> {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data"))
    throw new AppError("INVALID_INPUT", "Expected an assignment form.", 415);
  const limit = MAX_PDF_BYTES + 100_000;
  const reader = request.body?.getReader();
  if (!reader)
    throw new AppError("INVALID_INPUT", "The assignment form is empty.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new AppError(
        "INPUT_TOO_LARGE",
        "Choose a PDF no larger than 4 MB.",
        413,
      );
    }
    chunks.push(value);
  }
  try {
    return await new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": request.headers.get("content-type")! },
    }).formData();
  } catch {
    throw new AppError(
      "INVALID_INPUT",
      "The assignment form could not be read.",
    );
  }
}
