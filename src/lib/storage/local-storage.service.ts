import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { IStorageService, UploadedFileResult } from './storage.interface';

export class LocalStorageService implements IStorageService {
  private basePath: string;

  constructor(customBasePath?: string) {
    const envPath = customBasePath || process.env.FILE_STORAGE_PATH || './storage';
    this.basePath = path.isAbsolute(envPath)
      ? envPath
      : path.join(/*turbopackIgnore: true*/ process.cwd(), envPath);
  }

  private async ensureDir(dirPath: string): Promise<void> {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }

  private sanitizeFilename(filename: string): string {
    return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
  }

  async upload(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    subDir: string = ''
  ): Promise<UploadedFileResult> {
    const ext = path.extname(originalName) || '';
    const uniqueId = crypto.randomBytes(16).toString('hex');
    const safeBaseName = this.sanitizeFilename(path.basename(originalName, ext));
    const internalName = `${Date.now()}-${uniqueId}-${safeBaseName}${ext}`;

    const targetDir = subDir ? path.join(this.basePath, subDir) : this.basePath;
    await this.ensureDir(targetDir);

    const fullPath = path.join(targetDir, internalName);
    await fs.writeFile(fullPath, buffer);

    const relativePath = subDir
      ? path.join(subDir, internalName).replace(/\\/g, '/')
      : internalName;

    return {
      originalName,
      internalName,
      relativePath,
      mimeType,
      size: buffer.length,
    };
  }

  async get(relativePath: string): Promise<Buffer | null> {
    try {
      // Prevent path traversal
      const safeRelative = path.normalize(relativePath).replace(/^(\.\.[\/\\])+/, '');
      const fullPath = path.join(this.basePath, safeRelative);
      
      // Verify safe directory
      if (!fullPath.startsWith(this.basePath)) {
        throw new Error('Akses file di luar direktori penyimpanan ditolak.');
      }

      return await fs.readFile(fullPath);
    } catch {
      return null;
    }
  }

  async delete(relativePath: string): Promise<boolean> {
    try {
      const safeRelative = path.normalize(relativePath).replace(/^(\.\.[\/\\])+/, '');
      const fullPath = path.join(this.basePath, safeRelative);

      if (!fullPath.startsWith(this.basePath)) {
        throw new Error('Akses file di luar direktori penyimpanan ditolak.');
      }

      await fs.unlink(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      const safeRelative = path.normalize(relativePath).replace(/^(\.\.[\/\\])+/, '');
      const fullPath = path.join(this.basePath, safeRelative);
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  getUrl(relativePath: string): string {
    // Dilayani melalui Next.js API route /api/files/[...path]
    return `/api/files/${encodeURIComponent(relativePath)}`;
  }
}
