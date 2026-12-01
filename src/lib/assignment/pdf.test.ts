import { describe, expect, it, vi } from "vitest";
import { PDFParse } from "pdf-parse";
import {
  extractAssignmentPdf,
  readAssignmentMultipart,
  MAX_PDF_BYTES,
} from "./pdf";
function pdfFile(text: string, count = 1) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${Array.from({ length: count }, (_, i) => `${4 + 2 * i} 0 R`).join(" ")}] /Count ${count} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  for (let i = 0; i < count; i++) {
    const stream = `BT /F1 12 Tf 50 750 Td (${text}) Tj ET`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + 2 * i} 0 R >>`,
      `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    );
  }
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const [i, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(body));
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join(
      "",
    )}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new File([body], "rubric.pdf", { type: "application/pdf" });
}
describe("assignment PDF intake", () => {
  it("extracts selectable text from an actual PDF", async () => {
    expect(
      await extractAssignmentPdf(
        pdfFile(
          "Research student events and present five findings to your group.",
        ),
      ),
    ).toContain("Research student events");
  });
  it("does not mistake page-number footers for selectable assignment text", async () => {
    await expect(extractAssignmentPdf(pdfFile("", 4))).rejects.toMatchObject({
      code: "PDF_NEEDS_TEXT",
      status: 422,
    });
  });
  it("rejects a PDF above the page limit before text extraction", async () => {
    await expect(
      extractAssignmentPdf(pdfFile("A short page", 21)),
    ).rejects.toMatchObject({ status: 413 });
  });
  it("rejects spoofed and oversized files before parsing", async () => {
    await expect(
      extractAssignmentPdf(
        new File(["not a pdf"], "rubric.pdf", { type: "application/pdf" }),
      ),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      extractAssignmentPdf(
        new File([new Uint8Array(MAX_PDF_BYTES + 1)], "large.pdf", {
          type: "application/pdf",
        }),
      ),
    ).rejects.toMatchObject({ status: 413 });
  });
  it("gives a specific paste-text fallback for encrypted PDFs", async () => {
    const error = new Error("Password needed");
    error.name = "PasswordException";
    const spy = vi
      .spyOn(PDFParse.prototype, "getInfo")
      .mockRejectedValueOnce(error);
    await expect(
      extractAssignmentPdf(pdfFile("Encrypted fixture")),
    ).rejects.toMatchObject({
      message: expect.stringContaining("Password-protected"),
      status: 422,
    });
    spy.mockRestore();
  });
  it("bounds the actual multipart stream without relying on Content-Length", async () => {
    const request = new Request("https://evenly.test/api/assignment", {
      method: "POST",
      headers: { "content-type": "multipart/form-data; boundary=x" },
      body: new Uint8Array(MAX_PDF_BYTES + 100001),
    });
    await expect(readAssignmentMultipart(request)).rejects.toMatchObject({
      status: 413,
    });
  });
  it("parses a real multipart form and rejects missing content types", async () => {
    const body = new FormData();
    body.set("title", "Course project");
    body.set(
      "pdf",
      pdfFile("Research and present your findings to the class next week."),
    );
    const result = await readAssignmentMultipart(
      new Request("https://evenly.test", { method: "POST", body }),
    );
    expect(result.get("title")).toBe("Course project");
    expect(result.get("pdf")).toBeInstanceOf(File);
    await expect(
      readAssignmentMultipart(
        new Request("https://evenly.test", { method: "POST", body: "invalid" }),
      ),
    ).rejects.toMatchObject({ status: 415 });
  });
});
