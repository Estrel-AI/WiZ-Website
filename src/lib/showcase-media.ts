import path from "node:path";

// Inside public/uploads, which the Docker volume keeps between deployments.
export const SHOWCASE_DIR = path.join(process.cwd(), "public", "uploads", "showcase");

export const SHOWCASE_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};
