
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makePda} from '../codec.mjs';
const require=createRequire(new URL('../../private-preview/package.json',import.meta.url));
const {PublicKey}=require('@solana/web3.js');
test('real existing Solana SDK derives independently supplied Freenet account addresses',()=>{
 const p=makePda(PublicKey),mint='4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump';
 const config=p.sharing(mint);
 assert.equal(config,'2hBvGpTKgn67fbwubkvg3Ddu3pdKdjxEw6qq3JA6NcJc');
 assert.equal(p.vault(config),'8FbZcERpU9DJmX97ZNULWzk3AaCMBaGTduQZEtZdF4G1');
 assert.equal(p.ata(p.authority(config)),'U68FoR37p54RSRfQDhcJkshCmRBG9xt4uAD46ULvkx7');
 assert.equal(p.relay(mint,'DvQ2iKCzSbrc7fySnhWwQ1vzJbfdAdkuSKRLqNHhZmvb'),'8HEfeMa18qbNWDTDu3ficfCmYeLTD8YuwDwpBfcQRH7D');
});
