/**
 * The largest attachments Orbit previews, by kind.
 */
export const previewLimits: { readonly image: number; readonly text: number; readonly pdf: number } = {
  image: 10 * 1024 * 1024,
  text: 1024 * 1024,
  pdf: 50 * 1024 * 1024,
};
