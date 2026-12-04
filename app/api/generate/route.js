import { generatePaper, regenerateQuestion } from "@/lib/generate";
import { checkRateLimit, getUser, json } from "@/lib/server";

export const maxDuration = 300;

export async function POST(req) {
  try {
    const { config, regenerate } = await req.json();
    if (!config?.learningArea || !config?.grade) return json({ error: "Choose a grade and learning area first." }, 400);

    if (regenerate) {
      const question = await regenerateQuestion(config, regenerate);
      return json({ question });
    }

    const user = await getUser(req);
    const rl = await checkRateLimit(req, user);
    if (!rl.ok) {
      return json({ error: `You have reached today's free limit of ${rl.limit} papers${user ? "" : ". Sign in (free) to generate more"}.` }, 429);
    }
    const paper = await generatePaper(config);
    return json({ paper });
  } catch (e) {
    console.error(e);
    return json({ error: e.message || "Generation failed. Please try again." }, 500);
  }
}
