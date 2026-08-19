export type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string };

export function actionError(error: unknown, fallback: string): ActionResult<never> {
  const message = error instanceof Error ? error.message : fallback;
  return { success: false, error: message || fallback };
}
