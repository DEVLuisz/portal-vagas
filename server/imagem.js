import multer from "multer";
import sharp from "sharp";
import { ErroHttp } from "./erros.js";

export const LIMITE_MB = 10;

export const uploadImagem = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITE_MB * 1024 * 1024, files: 1, fields: 12, fieldSize: 16 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new ErroHttp(400, "Envie uma imagem (JPG, PNG ou WebP)."));
    }
    return cb(null, true);
  },
}).single("imagem");

const FORMATOS = ["jpeg", "png", "webp", "avif", "gif"];

// Toda imagem é convertida para WebP de no máximo 1600 px: fica leve para o
// site (em geral 100–250 KB) e o conteúdo real é conferido pelo sharp, não só
// pela extensão. rotate() endireita fotos de celular (EXIF) e os metadados
// (localização GPS, modelo do aparelho) são descartados.
export const processarImagem = async (buffer) => {
  try {
    const base = sharp(buffer, { limitInputPixels: 60_000_000 });
    const meta = await base.metadata();
    if (!FORMATOS.includes(meta.format)) throw new Error("formato");
    return await base
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new ErroHttp(400, "Não foi possível ler a imagem. Envie um JPG, PNG ou WebP válido.");
  }
};
