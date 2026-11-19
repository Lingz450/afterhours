export const VOICE_PART_BYTES = 512 * 1024;
export const VOICE_MAX_BYTES = 10 * 1024 * 1024;
export function encodeVoice(bytes: ArrayBuffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () =>
      reject(
        new Error(
          "Could not read that recording. Your note is still available to retry.",
        ),
      );
    reader.readAsDataURL(new Blob([bytes]));
  });
}
