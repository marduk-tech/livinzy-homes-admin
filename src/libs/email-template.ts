// {{name}} placeholders (also Mailjet's {{var:name}} / {{var:name:"default"}}),
// matching what the services API fills in
const PLACEHOLDER = /\{\{\s*(?:var:)?([\w.]+)(?::\s*"([^"]*)")?\s*\}\}/g;

export const getTemplateVariables = (
  ...texts: (string | null | undefined)[]
) => {
  const names = new Set<string>();
  texts.forEach((text) => {
    for (const [, key] of (text || "").matchAll(PLACEHOLDER)) names.add(key);
  });
  return [...names];
};

// only the ones without a default - they'd render blank if left empty
export const getRequiredTemplateVariables = (
  ...texts: (string | null | undefined)[]
) => {
  const names = new Set<string>();
  texts.forEach((text) => {
    for (const [, key, fallback] of (text || "").matchAll(PLACEHOLDER)) {
      if (fallback === undefined) names.add(key);
    }
  });
  return [...names];
};
