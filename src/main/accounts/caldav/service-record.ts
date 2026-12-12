/**
 * One DNS SRV record (RFC 2782): where a service is offered.
 */
export interface ServiceRecord {
  readonly name: string;
  readonly port: number;
  readonly priority: number;
  readonly weight: number;
}
