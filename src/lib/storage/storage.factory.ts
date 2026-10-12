import { IStorageService } from './storage.interface';
import { LocalStorageService } from './local-storage.service';

class StorageFactory {
  private static instance: IStorageService | null = null;

  public static getStorage(): IStorageService {
    if (!StorageFactory.instance) {
      const driver = process.env.FILE_STORAGE_DRIVER || 'local';

      switch (driver.toLowerCase()) {
        case 'local':
          StorageFactory.instance = new LocalStorageService();
          break;
        default:
          // Driver siap diekstensi di masa depan (misal: S3, MinIO)
          StorageFactory.instance = new LocalStorageService();
          break;
      }
    }

    return StorageFactory.instance;
  }
}

export const storageService = StorageFactory.getStorage();
export { StorageFactory };
