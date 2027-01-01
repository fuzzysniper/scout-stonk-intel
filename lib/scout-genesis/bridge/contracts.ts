import type {GenesisEvidence,GenesisStage,GenesisTracking,GenesisCheckpoint} from '../contracts';
/** Authenticated private response only. Never an analytics/log/artifact export. */
export type GenesisAdapterEvidence={
 version:'genesis-live-bridge/1';adapterCommit:'f40ccb5cd4673841b481555b9e43eaed6982abdf';
 mint:string;stage:GenesisStage;pool:string|null;quoteMint:string|null;curve:string|null;
 slot:number|null;finality:'finalized'|'unavailable';sourceAt:null;
 requestStartedAt:number;receivedAt:number;finalizedReceivedAt:number;responseHash:string|null;
 accounts:{address:string;owner:string;size:number;sha256:string}[];
 reserveMarkSol:number|null;markKind:'marginal-reserve-ratio-not-executable';
 economics:'unavailable';reason:null|'unverified_or_unavailable';
};
export type GenesisBridgeEvidence=GenesisEvidence&{
 adapterEvidence:GenesisAdapterEvidence;sourceAt:null;priceUsd:null;priceVerified:false;
 liquidityUsd:null;ageMs:null;quotes:[];graduation:null;
};
export type GenesisVenueRecords={
 version:'genesis-venue-records/1';independentSamples:false;
 groups:{stage:GenesisStage;pool:string|null;quoteMint:string|null;firstObservedAt:number;
 verifiedTransitionAt:null;pricedBaseline:null;
 records:{kind:string;dueAt:number;receivedAt:number;sourceAt:null;slot:number|null;responseHash:string|null}[]}[];
 unobserved:{kind:string;state:GenesisCheckpoint['state'];reason:string}[];
 missingCount:number;pendingCount:number;economicContinuity:string;
};
export type GenesisBridgeTracking=Omit<GenesisTracking,'rows'>&{
 rows:(Omit<GenesisTracking['rows'][number],'initial'|'checkpoints'>&{
  initial:(GenesisEvidence&{adapterEvidence?:GenesisAdapterEvidence})|null;
  checkpoints:(Omit<GenesisCheckpoint,'evidence'>&{evidence:(GenesisEvidence&{adapterEvidence?:GenesisAdapterEvidence})|null})[];
  venueRecords?:GenesisVenueRecords;
 })[];
};
