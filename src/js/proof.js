import { solveChallengeWorkers } from "altcha-lib";
import SolverWorker from "altcha/workers/pbkdf2?worker";
import { AGENT_URL } from "./agent.js";

const LIFETIME = 8 * 60 * 1000;
const WORKERS = Math.min(4, navigator.hardwareConcurrency || 2);

let proof = null;
let startedAt = 0;

async function solve() {
  const response = await fetch(`${AGENT_URL}/challenge`);
  if (!response.ok) throw new Error(`Challenge: ${response.status}`);
  const challenge = await response.json();
  const solution = await solveChallengeWorkers({
    challenge,
    concurrency: WORKERS,
    createWorker: () => new SolverWorker(),
  });
  if (!solution) throw new Error("Challenge: no solution");
  return btoa(JSON.stringify({ challenge, solution }));
}

export function prepareProof() {
  if (proof && Date.now() - startedAt < LIFETIME) return;
  startedAt = Date.now();
  const current = solve();
  proof = current;
  current.catch(() => {
    if (proof === current) proof = null;
  });
}

export function takeProof() {
  prepareProof();
  const current = proof;
  proof = null;
  return current;
}
