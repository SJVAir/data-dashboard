/**
 * Waits until the animations running in `el` (and its subtree) have stopped. A cancelled animation
 * (e.g. a CSS transition replaced by another style change) rejects `finished` with an AbortError;
 * it has stopped too, so that counts as settled rather than failing the test. An endless one (a
 * loading skeleton's pulse) never finishes, so it isn't waited on.
 */
export async function animationsSettled(el: Element): Promise<void> {
	await Promise.all(
		el
			.getAnimations({ subtree: true })
			.filter((a) => a.effect?.getTiming().iterations !== Infinity)
			.map((a) => a.finished.catch(() => {}))
	);
}
