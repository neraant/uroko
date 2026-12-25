import type { DevFileNameType } from "@/module/dev-file/utils/dev-file.const";

const toBytes = (text: string) => new TextEncoder().encode(text);

const PHOTO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <rect width="900" height="1200" fill="#fffdf5"/>
  <path d="${Array.from({ length: 19 }, (_, line) => `M0 ${line * 60 + 90}H900`).join("")}" stroke="#bcd3f2" stroke-width="2"/>
  <path d="M110 0V1200" stroke="#f0a3a3" stroke-width="3"/>
  <g font-family="cursive" font-size="44" fill="#26316b">
    <text x="140" y="140">Homework, 12 May</text>
    <text x="140" y="260">1. She has lived here since 2019.</text>
    <text x="140" y="380">2. They were cooking when I came.</text>
    <text x="140" y="500">3. If I knew, I would tell you.</text>
  </g>
</svg>`;

type PdfPageType = { width: number; height: number; lines: string[] };

const PAGES: PdfPageType[] = [
  {
    width: 595,
    height: 842,
    lines: ["Unit 1. Present Perfect", "1. I ____ (live) here since 2019.", "2. She ____ (lose) her keys."],
  },
  { width: 595, height: 842, lines: ["Unit 2. Past Continuous", "1. They ____ (cook) when I came."] },
  { width: 842, height: 595, lines: ["Unit 3. Table of irregular verbs", "go - went - gone", "see - saw - seen"] },
  ...Array.from({ length: 9 }, (_, index) => ({ width: 595, height: 842, lines: [`Unit ${index + 4}. Practice`] })),
];

function createPdf(pages: PdfPageType[]): string {
  const pageIds = pages.map((_, index) => index * 2 + 4);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ...pages.flatMap(({ width, height, lines }, index) => {
      const text = lines.map((line) => `(${line}) Tj T*`).join(" ");
      const content = `BT /F1 24 Tf 40 TL 60 ${height - 80} Td ${text} ET`;
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents ${index * 2 + 5} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
        `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      ];
    }),
  ];

  let pdf = "%PDF-1.7\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  const size = objects.length + 1;
  return `${pdf}xref\n0 ${size}\n0000000000 65535 f \n${offsets.join("")}trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF`;
}

function createWav(): Uint8Array {
  const sampleRate = 8000;
  const notes = [262, 294, 330, 349, 392, 440, 494, 523];
  const samples = Int16Array.from({ length: sampleRate * notes.length }, (_, index) => {
    const position = index % sampleRate;
    const frequency = notes[Math.floor(index / sampleRate)] ?? 0;
    return Math.sin((2 * Math.PI * frequency * position) / sampleRate) * 8000 * (1 - position / sampleRate);
  });

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + samples.byteLength, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(samples.byteLength, 40);
  return Buffer.concat([header, Buffer.from(samples.buffer)]);
}

export const SAMPLE_BODIES: Record<DevFileNameType, Uint8Array> = {
  "Homework photo.svg": toBytes(PHOTO),
  "Exercises.pdf": toBytes(createPdf(PAGES)),
  "Listening.wav": createWav(),
  "Damaged.pdf": toBytes("This is not a PDF"),
  "Vocabulary.csv": toBytes("word,translation\nbridge,puente\n"),
};
