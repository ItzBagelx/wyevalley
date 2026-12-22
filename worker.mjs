/**
 * Worker entry point: wraps the OpenNext worker with the edge cache policy.
 *
 * Plain .mjs on purpose: the OpenNext import only exists after the build, and
 * this keeps it out of Next's TypeScript check.
 */
import openNextWorker from "./.open-next/worker.js";
import { applyCachePolicy } from "./edge-cache-policy.mjs";

const worker = {
  async fetch(request, env, ctx) {
    return applyCachePolicy(request, await openNextWorker.fetch(request, env, ctx));
  },
};

export default worker;
