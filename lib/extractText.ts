import { docxToText, pdfToText } from '@/lib/document-text';

export const ACCEPTED_DOCUMENT_TYPES =
  '.pdf,.docx,.txt,.md,.csv,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

/** Öğretmenin seçtiği PDF / DOCX / TXT dosyasını düz metne çevirir. */
export async function extractDocumentText(file: File): Promise<string> {
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new Error('Dosya en fazla 10 MB olabilir.');
  }

  const name = file.name.toLowerCase();

  if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.csv')) {
    return (await file.text()).trim();
  }

  if (name.endsWith('.docx')) {
    return docxToText(await file.arrayBuffer());
  }

  if (name.endsWith('.pdf')) {
    return pdfToText(await file.arrayBuffer());
  }

  throw new Error('Desteklenmeyen dosya türü. PDF, DOCX veya TXT yükleyin.');
}
