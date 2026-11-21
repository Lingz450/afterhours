export async function prepareProfilePhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a JPG, PNG, or WebP photo.");
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Choose a photo smaller than 10 MB.");
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error("That photo could not be opened. Try another image.");
  }
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the photo.");
    // Centre crop, re-encode, and discard the original file and its metadata.
    const side = Math.min(image.width, image.height);
    context.fillStyle = "#f1eee7";
    context.fillRect(0, 0, 256, 256);
    context.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      256,
      256,
    );
    const photo = canvas.toDataURL("image/jpeg", 0.8);
    if (!photo.startsWith("data:image/jpeg;base64,") || photo.length > 87407)
      throw new Error("That photo is too detailed. Try a smaller image.");
    return photo;
  } finally {
    image.close();
  }
}
