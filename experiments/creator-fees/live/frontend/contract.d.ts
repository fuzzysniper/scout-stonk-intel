/** Frontend-only projection of current live/lookup.mjs. No upstream schema change. */
export type DisplayMode='live'|'synthetic'|'reference'|'no-sharing';
export interface LookupResponse {
 mint:string; slot:number; blockTime:string|null; fetched:string;
 ids:{config:string;pool:string;swapVault:string;bondingVault:string;[key:string]:unknown};
 recipients:{address:string;bps:number}[];adminRevoked:boolean;
 wrapped:string|null;sol:string|null;
 beneficiary:null|{name:string;id:string;config:string;address:string;bps:number;ein?:string;
 total:string|null;last:string|null;net:string|null;count:number|null};
}
export interface RecipientView {address:string|null;bps:number;name:string|null;kind:'wallet'|'relay'|'reported'}
export interface BeneficiaryView {
 name:string;id:string|null;config:string|null;address:string|null;bps:number;ein:string|null;
 total:string|null;last:string|null;net:string|null;count:number|null;
}
export interface FeeView {
 version:'fee-view/1';mode:DisplayMode;mint:string;name:string;identityNote:string;
 observedAt:string|null;fetched:string|null;slot:number|null;adminRevoked:boolean|null;
 recipients:RecipientView[];beneficiary:BeneficiaryView|null;
 ids:Record<string,string>;unclaimed:string|null;wrapped:string|null;sol:string|null;
 source:string;scope:string;unknowns:string[];contradiction:string|null;
}
// adaptService is the only service->view seam. A/B schema changes require a new,
// tested adapter; no guessed aliases or automatic recognition of response.mode.
