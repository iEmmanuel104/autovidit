import { v4 as uuid } from 'uuid';
import { supabase } from '../config/supabase.js';

interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
}

export async function upload(file: UploadedFile) {
  const ext = file.originalname.split('.').pop() || 'bin';
  const fileName = `${uuid()}.${ext}`;
  const filePath = `assets/${fileName}`;

  const { error } = await supabase.storage
    .from('media')
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from('media')
    .getPublicUrl(filePath);

  return {
    url: urlData.publicUrl,
    path: filePath,
    filename: fileName,
  };
}
