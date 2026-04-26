import multer, { FileFilterCallback } from "multer";
import path from "path";
import fs from "fs";
import { Request } from "express";
import { ApiError } from "../../common/api-error";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif"];
const MAX_SIZE_BYTES = (parseInt(process.env.MAX_FILE_SIZE_MB || "10")) * 1024 * 1024;

const uploadDir = process.env.UPLOAD_DIR || "uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ApiError("Only jpg, png, gif files are allowed", 400));
  }
}

export const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_SIZE_BYTES } });
