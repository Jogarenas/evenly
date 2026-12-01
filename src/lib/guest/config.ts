export function guestPreviewEnabled() {
  return process.env.GUEST_PREVIEW_ENABLED !== "false";
}
