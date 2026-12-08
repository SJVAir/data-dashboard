/** Escapes Markdown-significant characters so a label renders as plain text: \ ` * _ [ ] < & ~ #. */
export function escapeMarkdownText(text: string): string {
	return text.replace(/[\\`*_[\]<&~#]/g, "\\$&");
}

/** Calls a message with each name escaped (the names are other messages' output). */
export function withNames<P extends Record<keyof P, unknown>>(
	message: (params: P) => string,
	names: NoInfer<{ [K in keyof P]: () => string }>
): string {
	const params = {} as Record<string, string>;
	for (const key of Object.keys(names)) {
		params[key] = escapeMarkdownText(names[key as keyof P]());
	}
	return message(params as P);
}
