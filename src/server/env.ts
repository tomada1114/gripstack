import "server-only";

import { PHASE_PRODUCTION_BUILD } from "next/constants";
import * as z from "zod";

/**
 * A variable that may be absent, where a blank value means the same as absent.
 *
 * @remarks
 * `.env.example` ships every name with an empty value, so copying it to `.env`
 * — the first thing anyone does with a fresh checkout — leaves `KEY=` in the
 * environment. Node reports that as `""`, not as a missing key, and treating
 * the two differently would make a copied example file a configuration error.
 *
 * The value is trimmed rather than kept as written, because surrounding
 * whitespace is never part of any value here. A secret pasted out of a manager
 * with a trailing newline would otherwise be a key no caller can present in a
 * matching form: a bearer token cannot carry leading or trailing whitespace, so
 * an untrimmed `API_ACCESS_KEY` would refuse every request, including one
 * sending the exact configured value.
 */
const optionalSetting = z
  .string()
  .transform((raw) => {
    const value = raw.trim();
    return value === "" ? undefined : value;
  })
  .optional();

/**
 * Every environment variable this application reads.
 *
 * @remarks
 * Adding a name here obliges a matching line in `.env.example`;
 * `tests/server-env.test.ts` asserts that correspondence rather than trusting
 * it.
 */
const serverEnvShape = z.object({
  /**
   * The shared secret a caller of a billed endpoint must present.
   *
   * @remarks
   * Required while the server wires something that bills a provider, which it
   * says through {@link ServerEnvRequirements.billsAProvider}; optional
   * otherwise, when there is nothing to protect.
   *
   * `API_ACCESS_KEY` is authentication only. This app ships neither a rate
   * limit nor a concurrency limit; a deployment with a billed endpoint must
   * apply its deployment-wide caller-throughput policy at an edge or gateway
   * before a request reaches the app. See `building-app-routes` for that
   * guidance.
   */
  API_ACCESS_KEY: optionalSetting,
});

/** The validated environment, as the rest of `src/server/` sees it. */
export type ServerEnv = z.infer<typeof serverEnvShape>;

/** What the server's own wiring has to tell {@link readServerEnv} about itself. */
export interface ServerEnvRequirements {
  /**
   * Whether an endpoint the server wires bills a provider per answer.
   *
   * @remarks
   * A Route Handler has nothing in front of it: `src/proxy.ts`'s matcher
   * excludes `api` outright. So an endpoint that costs money to answer must not
   * also be open, and `true` here is what makes that impossible to forget —
   * `readServerEnv` throws without `API_ACCESS_KEY`.
   *
   * It is the wiring that decides this, never which credentials the
   * environment happens to hold. `NEXT_PHASE` lifts it during `next build`
   * only — see `isProductionBuild` for why.
   */
  readonly billsAProvider: boolean;
}

/** The shape, plus the rule that holds while a provider bills. */
const billedServerEnvSchema = serverEnvShape.superRefine((env, ctx) => {
  if (env.API_ACCESS_KEY === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["API_ACCESS_KEY"],
      // The name, never a value: this reaches a log and a crash report.
      message:
        "API_ACCESS_KEY is required because the server wires an endpoint that bills a provider for every answer. Nothing in front of that endpoint authenticates a caller, so it must not be left open.",
    });
  }
});

/** Every name {@link serverEnvShape} declares, for the `.env.example` check. */
export const SERVER_ENV_NAMES: readonly string[] = Object.keys(serverEnvShape.shape);

/**
 * Whether this process is `next build` evaluating route modules.
 *
 * @remarks
 * `next build` imports every route module to collect its segment config, so a
 * module that reads the environment at load would make a build demand the
 * production credentials, and CI, which holds none, could not build at all.
 * Next sets `NEXT_PHASE` for exactly this phase before it spawns the workers
 * that do it, and nothing is served during it, so the shape is still validated
 * there and only the billed rule waits for the server that answers a request.
 *
 * Nothing stops `NEXT_PHASE` reaching a running server — a build-stage
 * variable copied into a runtime image — so a billed endpoint cannot treat this
 * rule as its only guard.
 */
function isProductionBuild(): boolean {
  return process.env["NEXT_PHASE"] === PHASE_PRODUCTION_BUILD;
}

/**
 * Reads and validates `process.env`.
 *
 * @remarks
 * This is the only place in `src/` that touches `process.env`; every other
 * module receives what it needs as an argument. Keeping the read here is what
 * makes "where does this secret enter the process" a question a reader answers
 * by opening one file.
 *
 * It throws rather than returning a `Result`: a malformed environment is a
 * deployment mistake with no caller-side recovery, so failing where it is read
 * is more useful than threading an error through code that cannot act on it.
 *
 * @param requirements - What the server's own wiring demands of the
 * environment; see {@link ServerEnvRequirements}.
 * @returns The validated environment.
 * @throws A `ZodError` naming every variable that did not match its shape, or
 * the `API_ACCESS_KEY` a billed endpoint obliges.
 */
export function readServerEnv(requirements: ServerEnvRequirements): ServerEnv {
  const schema =
    requirements.billsAProvider && !isProductionBuild()
      ? billedServerEnvSchema
      : serverEnvShape;
  return schema.parse(process.env);
}
