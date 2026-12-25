import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

type ContextType = { params: Promise<{ folder: string; file: string }> };

const PDFJS = join(process.cwd(), "node_modules/pdfjs-dist");
const FOLDERS = ["cmaps", "iccs", "standard_fonts", "wasm"];
const CONTENT_TYPES: Record<string, string> = { js: "text/javascript", wasm: "application/wasm" };

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  const files = await Promise.all(
    FOLDERS.map(async (folder) => ({ folder, names: await readdir(join(PDFJS, folder)) })),
  );
  return files.flatMap(({ folder, names }) => names.map((file) => ({ folder, file })));
}

export async function GET(_request: Request, { params }: ContextType): Promise<Response> {
  const { folder, file } = await params;
  const contentType = CONTENT_TYPES[file.split(".").at(-1) ?? ""] ?? "application/octet-stream";
  return new Response(new Uint8Array(await readFile(join(PDFJS, folder, file))), {
    headers: { "content-type": contentType },
  });
}
