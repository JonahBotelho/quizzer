/** Serve the same grading HTTP handler in the Vercel Node.js runtime. */
import { handleGrading } from '../server/gradingHandler.js';

export default { fetch: (request: Request) => handleGrading(request) };
