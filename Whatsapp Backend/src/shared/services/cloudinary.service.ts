import cloudinary from '../utils/cloudinary.utils';
import { UploadApiResponse } from 'cloudinary';
import { Readable } from 'stream';

export const uploadToCloudinary = async (
    buffer: Buffer,
    folder: string,
    type: 'image' | 'raw',
    onProgress?: (percent: number) => void
): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        if (!buffer || buffer.length === 0) {
            reject(new Error('Invalid buffer: empty or null'));
            return;
        }

        const uploadOptions = {
            folder,
            overwrite: true,
            resource_type: type,
            chunk_size: 10 * 1024 * 1024,
        };

        const totalSize = buffer.length;
        let uploadedBytes = 0;

        const stream = cloudinary.uploader.upload_stream(uploadOptions, (err: any, result: any) => {
            if (err) {
                reject(err);
            } else {
                resolve(result!);
            }
        });

        const readable = Readable.from(buffer);

        readable.on('data', (chunk) => {
            uploadedBytes += chunk.length;
            const percent = Math.round((uploadedBytes / totalSize) * 100);
            if (onProgress) onProgress(percent);
        });

        readable.on('error', (error) => {
            reject(error);
        });

        stream.on('error', (error: any) => {
            reject(error);
        });

        readable.pipe(stream);
    });
};

export const uploadMultipleToCloudinary = async (
    files: Express.Multer.File[],
    folder: string,
    type: 'image' | 'raw'
): Promise<UploadApiResponse[]> => {
    const results: UploadApiResponse[] = [];

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const result = await uploadToCloudinary(file.buffer, folder, type);
        results.push(result);
    }

    return results;
};

export const deleteFromCloudinary = async (
    fileUrl: string,
    type: 'image' | 'raw' = 'image'
): Promise<void> => {
    const parts = fileUrl.split('/');
    const publicIdWithExt = parts[parts.length - 1];
    const publicId = publicIdWithExt.split('.')[0];

    let folder = '';
    const possibleFolders = ['E-Learning', 'Donation-System'];
    for (const folderName of possibleFolders) {
        if (parts.includes(folderName)) {
            folder = parts.slice(parts.indexOf(folderName)).slice(0, -1).join('/');
            break;
        }
    }

    const fullPublicId = folder ? `${folder}/${publicId}` : publicId;
    await cloudinary.uploader.destroy(fullPublicId, { resource_type: type });
};
