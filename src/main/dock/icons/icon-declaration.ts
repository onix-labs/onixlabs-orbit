/** An icon as a page's `<link>` or a manifest's `icons` describes it, before it is checked. */
export interface IconDeclaration {
  readonly address: string;
  readonly sizes: string | undefined;
  readonly type: string | undefined;
  readonly isMaskable: boolean;
}
