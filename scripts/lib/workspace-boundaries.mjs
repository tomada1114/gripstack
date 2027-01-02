// The ESLint rule that holds the borders of the workspace: what a package may know,
// what it publishes, and the direction of imports between the layers inside it.
//
// It resolves each specifier against the file that names it. `no-restricted-imports`
// matches text, and the text is ambiguous here: `../../player` is a folder of the same
// package from `src/a/b.ts` and another package from `src/a.ts`.
import { existsSync } from "node:fs";
import path from "node:path";

import { repoRoot } from "./node-tools.mjs";

/** The scope every project of the workspace is named under. */
const SCOPE = "@gripstack/";

/**
 * The folders under a project's `src/` that are layers, from the innermost out. A
 * file of the same name is the layer too, because `../entities` names either one.
 * Anything else there, the entry file above all, is outside all of them.
 *
 * @type {readonly (readonly string[])[]}
 */
const LAYERS = [["entities"], ["use-cases"], ["controllers", "presenters", "gateways"]];

/** The screen, the web framework and the host: what a mobile app does not have. */
const HOST =
  /^(?:(?:next|react)(?:-[\w-]+)?|@next|server-only|client-only|wrangler|@cloudflare)(?:\/|$)|^cloudflare:/;

/**
 * The projects whose source may import only what is listed, a library and a module of
 * Node included. A project that is not here may use any package and any library.
 *
 * @type {Readonly<Partial<Record<string, readonly string[]>>>}
 */
const ONLY = { "packages/player": ["@gripstack/contract"] };

/**
 * A file or an import target inside one project of the workspace.
 *
 * @typedef {object} Place
 * @property {string} project - `apps/<name>` or `packages/<name>`.
 * @property {string} inside - The path inside the project, `""` for the project itself.
 */

/**
 * @param {string} relative - Path relative to the repository root.
 * @returns {Place | undefined} `undefined` outside `apps/` and `packages/`.
 */
function placeOf(relative) {
  const [, project, inside = ""] =
    /^((?:apps|packages)\/[^/]+)(?:\/(.*))?$/.exec(relative) ?? [];
  return project === undefined ? undefined : { project, inside };
}

/**
 * @param {string} inside - A path inside a project.
 * @returns {number} The index in {@link LAYERS}, and its length outside every layer.
 */
function layerOf(inside) {
  const folder = /^src\/([^/.]+)/.exec(inside)?.[1] ?? "";
  const index = LAYERS.findIndex((folders) => folders.includes(folder));
  return index === -1 ? LAYERS.length : index;
}

/**
 * The repository path a specifier names, as far as a border depends on it.
 *
 * @param {string} file - The importing file, relative to the repository root.
 * @param {Place} from - The same file as a place.
 * @param {string} specifier
 * @returns {string | undefined} `undefined` for a library.
 */
function resolve(file, from, specifier) {
  if (specifier.startsWith(".")) {
    return path.posix.join(path.posix.dirname(file), specifier);
  }
  if (specifier.startsWith("@/")) {
    return path.posix.join(from.project, "src", specifier.slice("@/".length));
  }
  if (specifier.startsWith(SCOPE)) {
    const name = specifier.slice(SCOPE.length);
    const folder = name.split("/", 1)[0] ?? "";
    const kind = existsSync(path.join(repoRoot, "apps", folder)) ? "apps" : "packages";
    return `${kind}/${name}`;
  }
  return undefined;
}

/**
 * Whether a project's source imports more than {@link ONLY} leaves it.
 *
 * @param {Place} from
 * @param {string} specifier - A module outside the project.
 * @returns {boolean}
 */
function exceedsOnly(from, specifier) {
  const allowed = ONLY[from.project];
  return (
    allowed !== undefined &&
    from.inside.startsWith("src/") &&
    !allowed.includes(specifier)
  );
}

/**
 * The border an import crosses, if any.
 *
 * @param {string} file - The importing file, relative to the repository root, with `/`.
 * @param {string} specifier - The module as written.
 * @returns {"host" | "application" | "private" | "outwards" | "dependency" | undefined}
 */
function crossedBorder(file, specifier) {
  const from = placeOf(file);
  if (from === undefined) {
    return undefined;
  }
  const target = resolve(file, from, specifier);
  if (target === undefined) {
    if (from.project.startsWith("packages/") && HOST.test(specifier)) {
      return "host";
    }
    return exceedsOnly(from, specifier) ? "dependency" : undefined;
  }

  const to = placeOf(target);
  if (to === undefined) {
    // The root's scripts and data. A test may use them; what a project ships may not.
    return from.inside.startsWith("src/") ? "private" : undefined;
  }
  if (to.project === from.project) {
    const layer = layerOf(from.inside);
    return layer < LAYERS.length && layerOf(to.inside) > layer ? "outwards" : undefined;
  }
  if (to.project.startsWith("apps/")) {
    return "application";
  }
  if (!specifier.startsWith(SCOPE) || to.inside !== "") {
    return "private";
  }
  return exceedsOnly(from, specifier) ? "dependency" : undefined;
}

/**
 * @param {import("eslint").Rule.Node | null | undefined} node
 * @returns {string | undefined} The string a literal or a plain template spells.
 */
function textOf(node) {
  if (node?.type === "Literal") {
    return typeof node.value === "string" ? node.value : undefined;
  }
  return node?.type === "TemplateLiteral" && node.expressions.length === 0
    ? (node.quasis[0]?.value.cooked ?? undefined)
    : undefined;
}

/** @type {import("eslint").Rule.RuleModule} */
export const workspaceBoundaries = {
  meta: {
    type: "problem",
    docs: { description: "Hold the borders between packages and between layers." },
    schema: [],
    messages: {
      host: "packages/ knows no screen, no web framework and no host, so that a mobile app can share it: `{{specifier}}` belongs in an application under apps/. See the `structuring-packages` skill.",
      application:
        "Nothing imports an application: `{{specifier}}` is one. Move what is shared into a package. See the `structuring-packages` skill.",
      private:
        "`{{specifier}}` is private to another part of the repository. Import a package by its name alone, `@gripstack/<package>`, and publish what is missing there. See the `structuring-packages` skill.",
      dependency:
        "This package is shared as it is by every client and may import only what `ONLY` in scripts/lib/workspace-boundaries.mjs names for it, which leaves out `{{specifier}}`. See the `structuring-packages` skill.",
      outwards:
        "Imports point inwards, entities ← use-cases ← controllers, presenters and gateways, and `{{specifier}}` points outwards. Define an interface in the inner layer and hand the implementation in. See the `structuring-packages` skill.",
    },
  },
  create(context) {
    const file = path.relative(repoRoot, context.filename).split(path.sep).join("/");

    /** @param {unknown} source - The node that names a module, if it is a string. */
    const check = (source) => {
      const node = /** @type {import("eslint").Rule.Node | null | undefined} */ (
        source
      );
      const specifier = textOf(node);
      if (node == null || specifier === undefined) {
        return;
      }
      const messageId = crossedBorder(file, specifier);
      if (messageId !== undefined) {
        context.report({ node, messageId, data: { specifier } });
      }
    };

    return {
      ImportDeclaration: (node) => {
        check(node.source);
      },
      ExportNamedDeclaration: (node) => {
        check(node.source);
      },
      ExportAllDeclaration: (node) => {
        check(node.source);
      },
      ImportExpression: (node) => {
        check(node.source);
      },
      /** @param {{ source: unknown }} node - `import("x")` as a type. */
      TSImportType: (node) => {
        check(node.source);
      },
      "CallExpression[callee.name='require']":
        /** @param {{ arguments: unknown[] }} node */
        (node) => {
          check(node.arguments[0]);
        },
    };
  },
};
