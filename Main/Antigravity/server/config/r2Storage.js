const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const sharp = require('sharp');
const crypto = require('crypto');

const accountId = process.env.R2_ACCOUNT_ID || '';
const accessKeyId = process.env.R2_ACCESS_KEY_ID || '';
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || '';
const bucketName = process.env.R2_BUCKET_NAME || 'social-fusion-media';
const publicDomain = process.env.R2_PUBLIC_DOMAIN || '';

let s3Client = null;

if (accountId && accessKeyId && secretAccessKey) {
  s3Client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey
    }
  });
}

const uploadToR2 = async (fileBuffer, mimeType, folderPath = 'uploads') => {
  let processedBuffer = fileBuffer;
  let finalMimeType = mimeType;
  let ext = 'jpg';

  if (mimeType && mimeType.startsWith('image/')) {
    try {
      processedBuffer = await sharp(fileBuffer)
        .jpeg({ quality: 80 })
        .toBuffer();
      finalMimeType = 'image/jpeg';
      ext = 'jpg';
    } catch (err) {
      console.warn('Sharp compression fallback:', err.message);
    }
  } else if (mimeType && mimeType.startsWith('video/')) {
    ext = 'mp4';
  } else if (mimeType && mimeType.startsWith('audio/')) {
    ext = 'mp3';
  }

  const fileName = `${folderPath}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

  if (s3Client) {
    try {
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: fileName,
        Body: processedBuffer,
        ContentType: finalMimeType
      });
      await s3Client.send(command);

      if (publicDomain) {
        return `${publicDomain.replace(/\/$/, '')}/${fileName}`;
      }
      return `https://${bucketName}.${accountId}.r2.cloudflarestorage.com/${fileName}`;
    } catch (err) {
      console.error('Cloudflare R2 Upload Error:', err);
    }
  }

  // Fallback to data URI if R2 credentials are missing or call fails
  const base64 = processedBuffer.toString('base64');
  return `data:${finalMimeType || 'image/jpeg'};base64,${base64}`;
};

module.exports = {
  uploadToR2
};
