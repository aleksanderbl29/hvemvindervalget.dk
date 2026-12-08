export const MESSAGES = {
  "modelSummary.description":
    "Den mørke bjælke viser modellens gennemsnit. Den lyse markering viser {rangeLabel}.",
  "modelLanding.databaseNotConfigured":
    "Vi kan ikke vise prognosen endnu.",
} as const;

type MessageKey = keyof typeof MESSAGES;
type MessageParams = Record<string, string | number>;

export function formatMessage(key: MessageKey, params: MessageParams = {}): string {
  return MESSAGES[key].replace(/\{(\w+)\}/g, (_, token: string) => {
    const value = params[token];
    return value === undefined ? `{${token}}` : String(value);
  });
}
