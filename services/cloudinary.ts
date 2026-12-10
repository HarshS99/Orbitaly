import { v2 as cloudinary } from "cloudinary";
import { validateAttachmentDataUrl } from "@/lib/security";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export async function uploadImageAsset(
  dataUrl: string,
  folder = "orbitly"
): Promise<{ url: string; storedIn: "cloudinary" | "inline-validated" }> {
  const check = validateAttachmentDataUrl(dataUrl);
  if (!check.valid) {
    throw new Error(check.reason || "Invalid image");
  }

  if (!isCloudinaryConfigured()) {
    // Safe validated fallback when Cloudinary credentials are not set
    return { url: dataUrl, storedIn: "inline-validated" };
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  const uploaded = await cloudinary.uploader.upload(dataUrl, {
    folder,
    resource_type: "image",
    transformation: [{ quality: "auto", fetch_format: "auto", width: 1200, crop: "limit" }],
  });

  return { url: uploaded.secure_url, storedIn: "cloudinary" };
}
