// Exact #329 browser transport, wrapped only for bounded reads and strict receipt validation.
// This enables calls to existing same-origin contracts, NOT storage, owner enrollment or sources.
// B's literal installation gates remain OFF. Offline review cannot issue any request.
import {createTrackingPorts} from './tracking-transport.mjs';
const enabled=globalThis.SCOUT_OFFLINE!==true&&typeof location!=='undefined'&&location.protocol!=='file:';
const ports=createTrackingPorts({enabled});
export const privatePort=ports.privatePort;
export const newPairsPort=ports.newPairsPort;
