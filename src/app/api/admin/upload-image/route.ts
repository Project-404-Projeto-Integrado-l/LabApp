import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/supabase-server";

const ALLOWED_FOLDERS = new Set(["circuitos", "components"]);
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

function sanitizeFileName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/**
 * Faz upload de uma imagem (PNG, JPG, WEBP ou SVG) diretamente para a pasta public/ do repositório no GitHub.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const githubToken = process.env.GITHUB_TOKEN;
  const githubRepo =
    process.env.GITHUB_REPO || "Project-404-Projeto-Integrado-l/LabApp";
  const githubBranch = process.env.GITHUB_BRANCH || "main";

  if (!githubToken) {
    return NextResponse.json(
      {
        error:
          "GITHUB_TOKEN não configurado no servidor. Adicione o token na Vercel ou .env.local para habilitar o envio de imagens.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawFolder = formData.get("folder");
    const folder =
      typeof rawFolder === "string" && ALLOWED_FOLDERS.has(rawFolder)
        ? rawFolder
        : "components";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Nenhum arquivo de imagem enviado." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Formato inválido. Envie apenas PNG, JPG, WEBP ou SVG." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "A imagem deve ter no máximo 4 MB." },
        { status: 400 }
      );
    }

    const baseName = sanitizeFileName(file.name) || "imagem";
    const fileName = `${Date.now()}-${baseName}.${ext}`;
    const repoPath = `public/${folder}/${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const base64Content = Buffer.from(arrayBuffer).toString("base64");

    const ghResponse = await fetch(
      `https://api.github.com/repos/${githubRepo}/contents/${repoPath}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${githubToken}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({
          message: `chore(assets): adiciona imagem ${fileName} em ${folder}`,
          content: base64Content,
          branch: githubBranch,
        }),
      }
    );

    if (!ghResponse.ok) {
      const errData = await ghResponse.json().catch(() => ({}));
      return NextResponse.json(
        {
          error:
            "Erro ao enviar imagem para o GitHub: " +
            (errData.message || ghResponse.statusText),
        },
        { status: 502 }
      );
    }

    const rawUrl = `https://raw.githubusercontent.com/${githubRepo}/${githubBranch}/${repoPath}`;

    return NextResponse.json({
      path: `/${folder}/${fileName}`,
      rawUrl,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno ao enviar imagem.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
