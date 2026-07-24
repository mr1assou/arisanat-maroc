import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 120;

const UNRELATED_MESSAGE = "Please enter a PDF related to artisanat maroc.";

// Vision-capable model so scanned / image-only PDFs can be read
const MODEL = "gpt-4o";

const SYSTEM_PROMPT = `Tu es un expert en artisanat marocain (zellige, tapis, poterie, cuir, bijoux, bois sculpté, ferronnerie, broderie, dinanderie, etc.).

Tu reçois un PDF (texte et/ou pages scannées / images). Lis TOUT le contenu visible (OCR inclus).

1. Détermine si le document porte SUR l'artisanat marocain (produits, artisans, techniques, matériaux, marchés, régions liées à l'artisanat du Maroc).
2. Si OUI: extrais les données en tableaux. Traduis les en-têtes et valeurs en français si besoin.
3. Si NON: relatedToArtisanat = false et tables vides.

Réponds UNIQUEMENT avec un JSON valide (sans markdown) au format:
{
  "relatedToArtisanat": true | false,
  "summary": "court résumé en français si related, sinon chaîne vide",
  "tables": [
    {
      "title": "titre du tableau",
      "headers": ["col1", "col2", "..."],
      "rows": [
        ["val1", "val2", "..."]
      ]
    }
  ]
}

Règles:
- relatedToArtisanat = false si le PDF n'est pas clairement lié à l'artisanat marocain.
- Crée autant de tableaux que nécessaire (produits, artisans, matériaux, prix, régions/villes, techniques, etc.).
- Si une info manque, mets "" dans la cellule.
- Si relatedToArtisanat est false: tables: [] et summary: "".`;

async function tryExtractText(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse/lib/pdf-parse.js") as (
      data: Buffer
    ) => Promise<{ text: string }>;
    const data = await pdfParse(buffer);
    return (data.text || "").trim();
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY. Add it in Vercel Environment Variables." },
        { status: 500 }
      );
    }

    const openai = new OpenAI({ apiKey });

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier PDF fourni. Envoyez le champ 'file'." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Seuls les fichiers PDF sont acceptés." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length === 0)  {
      return NextResponse.json({ error: "Le fichier PDF est vide." }, { status: 400 });
    }

    // Optional text layer (helps when present); scanned PDFs rely on the file upload below
    const pdfText = await tryExtractText(buffer);
    const maxChars = 40000;
    const textHint =
      pdfText.length > 0
        ? pdfText.length > maxChars
          ? pdfText.slice(0, maxChars) + "\n\n[... texte tronqué ...]"
          : pdfText
        : "";

    const base64 = buffer.toString("base64");
    const fileDataUrl = `data:application/pdf;base64,${base64}`;

    const userText = [
      `Nom du fichier: ${file.name}`,
      "Analyse ce PDF (y compris pages scannées / images).",
      "Si ce n'est pas de l'artisanat marocain, mets relatedToArtisanat à false.",
      "Sinon extrais les données en tableaux (français).",
      textHint ? `\nTexte extrait automatiquement (peut être vide pour un scan):\n\n${textHint}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const completion = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "file",
              file: {
                filename: file.name.endsWith(".pdf") ? file.name : `${file.name}.pdf`,
                file_data: fileDataUrl,
              },
            },
            { type: "text", text: userText },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content || "{}";
    let parsed: {
      relatedToArtisanat?: boolean;
      summary?: string;
      tables?: Array<{
        title: string;
        headers: string[];
        rows: string[][];
      }>;
    };

    try {
      parsed = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "Réponse ChatGPT invalide (JSON non parsable).", raw },
        { status: 502 }
      );
    }

    const tables = Array.isArray(parsed.tables) ? parsed.tables : [];
    const hasTableData = tables.some(
      (t) => Array.isArray(t.rows) && t.rows.length > 0
    );

    const related =
      parsed.relatedToArtisanat === true ||
      (parsed.relatedToArtisanat !== false && hasTableData);

    if (!related) {
      return NextResponse.json(
        {
          error: UNRELATED_MESSAGE,
          relatedToArtisanat: false,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      fileName: file.name,
      relatedToArtisanat: true,
      summary: parsed.summary || "",
      tables,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur serveur inconnue";
    console.error("extract error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
