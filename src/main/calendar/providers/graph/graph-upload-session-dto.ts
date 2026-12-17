/**
 * Graph's answer to `createUploadSession`: where the file's pieces go. The address carries its own
 * authorisation, so no token is sent with them.
 */
export interface GraphUploadSessionDto {
  readonly uploadUrl: string;
}
