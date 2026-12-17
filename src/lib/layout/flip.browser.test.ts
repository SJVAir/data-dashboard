import { afterEach, expect, test } from "vitest";
import { Flip } from "./flip";

let container: HTMLElement | null = null;
afterEach(() => {
	container?.remove();
	container = null;
});

/** A container of two positioned items, with a 200 ms motion token. */
function setup(): { box: HTMLElement; a: HTMLElement; b: HTMLElement } {
	const box = document.createElement("div");
	box.style.setProperty("--motion-duration-base", "200ms");
	box.style.position = "relative";
	const item = (id: string, top: number) => {
		const el = document.createElement("div");
		el.dataset.flipId = id;
		Object.assign(el.style, {
			position: "absolute",
			top: `${top}px`,
			width: "50px",
			height: "50px"
		});
		box.append(el);
		return el;
	};
	const a = item("a", 0);
	const b = item("b", 60);
	document.body.append(box);
	container = box;
	return { box, a, b };
}
const swap = (a: HTMLElement, b: HTMLElement) =>
	([a.style.top, b.style.top] = [b.style.top, a.style.top]);
const running = (...els: HTMLElement[]) => els.flatMap((el) => el.getAnimations()).length;

test("a move animates", () => {
	const { box, a, b } = setup();
	const flip = new Flip();
	flip.measure(box, 12);
	swap(a, b);
	flip.play(box);
	expect(running(a, b)).toBe(2);
});

test("after the columns change the next play jumps", () => {
	const { box, a, b } = setup();
	const flip = new Flip();
	flip.measure(box, 12);
	flip.play(box);
	flip.measure(box, 1);
	swap(a, b);
	flip.play(box);
	expect(running(a, b)).toBe(0);
	flip.measure(box, 1);
	swap(a, b);
	flip.play(box);
	expect(running(a, b)).toBe(2);
});

test("a jump asked for at measure is for that play only", () => {
	const { box, a, b } = setup();
	const flip = new Flip();
	flip.measure(box, 1);
	flip.play(box);
	flip.measure(box, 1, true);
	flip.play(box);
	flip.measure(box, 1);
	swap(a, b);
	flip.play(box);
	expect(running(a, b)).toBe(2);
});

// Reading a box after another item's animation starts or stops forces the browser to restyle and
// lay out again, once per item: with a dashboard of frames that made each drag retarget 20–30
// passes (2026-12-17). `play` stops every running animation, reads every box, then animates.
test("play reads every box before it starts or stops any animation", () => {
	const { box, a, b } = setup();
	const flip = new Flip();
	flip.measure(box, 12);
	swap(a, b);
	flip.play(box);
	flip.measure(box, 12);
	// Both somewhere new, while the first moves are still running.
	a.style.top = "120px";
	b.style.top = "180px";
	const calls: string[] = [];
	for (const el of [a, b]) {
		const read = el.getBoundingClientRect.bind(el);
		el.getBoundingClientRect = () => (calls.push("read"), read());
		const animate = el.animate.bind(el);
		el.animate = (...args: Parameters<Element["animate"]>) => (
			calls.push("animate"),
			animate(...args)
		);
		for (const animation of el.getAnimations()) {
			const cancel = animation.cancel.bind(animation);
			animation.cancel = () => (calls.push("cancel"), cancel());
		}
	}
	flip.play(box);
	expect(calls).toEqual(["cancel", "cancel", "read", "read", "animate", "animate"]);
	expect(running(a, b)).toBe(2);
});
