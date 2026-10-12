export interface UploadedFileResult {
  originalName: string;
  internalName: string;
  relativePath: string;
  mimeType: string;
  size: number;
}

export interface IStorageService {
  upload(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    subDir?: string
  ): Promise<UploadedFileResult>;

  get(relativePath: string): Promise<Buffer | null>;

  delete(relativePath: string): Promise<boolean>;

  exists(relativePath: string): Promise<boolean>;

  getUrl(relativePath: string): string;
}
