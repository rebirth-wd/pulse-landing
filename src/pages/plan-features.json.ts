import type { APIRoute } from "astro";
import { planFeatures } from "../content/plan-features";

// What this build shows on its plan cards. The deploy workflow compares it with the Pulse API a few times a day
// and redeploys only when the operator has changed what a plan includes (pulse-app D62).
export const GET: APIRoute = () => new Response(JSON.stringify(planFeatures), { headers: { "content-type": "application/json" } });
