import multer from 'multer';
import { Request } from 'express';
import path from 'path';

export const storage = multer.memoryStorage();

const FileFilter = (req: Request, file: Express.Multer.File, cb: any) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!['.pdf', '.doc', '.docx', '.txt', '.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
    cb(new Error('Only these files are allowed (.pdf, .doc, .docx, .txt, .jpg, .jpeg, .png, .webp)'), false);
  } else {
    cb(null, true);
  }
};

// ✅ Upload Middlewares
export const uploadImage = multer({
  storage,
  fileFilter: FileFilter,
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 10 
  }, 
});
