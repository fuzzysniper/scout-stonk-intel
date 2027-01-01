import {createGenesisPort} from './genesis-transport.mjs';
// Same-origin owner API only. This does not configure or activate the backend.
export const privatePort=createGenesisPort({enabled:globalThis.SCOUT_OFFLINE!==true&&typeof location!=='undefined'&&location.protocol!=='file:'});
