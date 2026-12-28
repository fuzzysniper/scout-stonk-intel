import { demo } from './synthetic.mjs';
// No input paths, network, CLI provider tools or environment variables accepted.
process.stdout.write(`${JSON.stringify(demo(), null, 2)}\n`);
