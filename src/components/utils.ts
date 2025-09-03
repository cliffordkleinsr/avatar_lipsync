import type GUI from "lil-gui";
import {
	type Object3D,
	type SkinnedMesh,
	type Object3DEventMap,
	type Mesh,
	AnimationClip,
	MathUtils,
} from "three";

// expressions as a Map
export const facialExpressions = new Map<string, Record<string, number>>([
	["default", {}],
	[
		"smile",
		{
			browInnerUp: 0.17,
			eyeSquintLeft: 0.4,
			eyeSquintRight: 0.44,
			noseSneerLeft: 0.17,
			noseSneerRight: 0.14,
			mouthPressLeft: 0.61,
			mouthPressRight: 0.41,
		},
	],
	[
		"funnyFace",
		{
			jawLeft: 0.63,
			mouthPucker: 0.53,
			noseSneerLeft: 1,
			noseSneerRight: 0.39,
			mouthLeft: 1,
			eyeLookUpLeft: 1,
			eyeLookUpRight: 1,
			cheekPuff: 1,
			mouthDimpleLeft: 0.41,
			mouthRollLower: 0.32,
			mouthSmileLeft: 0.35,
			mouthSmileRight: 0.35,
		},
	],
	[
		"sad",
		{
			mouthFrownLeft: 1,
			mouthFrownRight: 1,
			mouthShrugLower: 0.78,
			browInnerUp: 0.45,
			eyeSquintLeft: 0.72,
			eyeSquintRight: 0.75,
			eyeLookDownLeft: 0.5,
			eyeLookDownRight: 0.5,
			jawForward: 1,
		},
	],
	[
		"surprised",
		{
			eyeWideLeft: 0.5,
			eyeWideRight: 0.5,
			jawOpen: 0.35,
			mouthFunnel: 1,
			browInnerUp: 1,
		},
	],
	[
		"angry",
		{
			browDownLeft: 1,
			browDownRight: 1,
			eyeSquintLeft: 1,
			eyeSquintRight: 1,
			jawForward: 1,
			jawLeft: 1,
			mouthShrugLower: 1,
			noseSneerLeft: 1,
			noseSneerRight: 0.42,
			eyeLookDownLeft: 0.16,
			eyeLookDownRight: 0.16,
			cheekSquintLeft: 1,
			cheekSquintRight: 1,
			mouthClose: 0.23,
			mouthFunnel: 0.63,
			mouthDimpleRight: 1,
		},
	],
	[
		"crazy",
		{
			browInnerUp: 0.9,
			jawForward: 1,
			noseSneerLeft: 0.57,
			noseSneerRight: 0.51,
			eyeLookDownLeft: 0.39,
			eyeLookUpRight: 0.4,
			eyeLookInLeft: 0.96,
			eyeLookInRight: 0.96,
			jawOpen: 0.96,
			mouthDimpleLeft: 0.96,
			mouthDimpleRight: 0.96,
			mouthStretchLeft: 0.27,
			mouthStretchRight: 0.28,
			mouthSmileLeft: 0.55,
			mouthSmileRight: 0.38,
			tongueOut: 0.96,
		},
	],
]);

// utility: apply a named expression to all meshes with morphs
export function resetExpression(root: Object3D) {
	root.traverse((child) => {
		if ((child as SkinnedMesh).isMesh) {
			const mesh = child as SkinnedMesh;
			if (!mesh.morphTargetInfluences) return;
			mesh.morphTargetInfluences.fill(0);
		}
	});
}

export function applyExpression(
	root: Object3D,
	expression: Record<string, number>,
) {
	resetExpression(root); // <- call it here
	root.traverse((child) => {
		if ((child as SkinnedMesh).isMesh) {
			const mesh = child as SkinnedMesh;
			if (!mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;

			Object.entries(expression).forEach(([name, value]) => {
				const idx = mesh.morphTargetDictionary?.[name];
				if (idx !== undefined) {
					mesh.morphTargetInfluences![idx] = value;
				}
			});
		}
	});
}

// example: set up lil-gui with buttons for each expression
export function setupFacialGui(root: Object3D, gui: GUI) {
	for (const [name, expression] of facialExpressions) {
		gui.add({ [name]: () => applyExpression(root, expression) }, name);
	}

	return gui;
}

export function morphTargets(
	root: Object3D<Object3DEventMap> | undefined,
	gui: GUI,
) {
	if (!root) return;
	const faceMesh = root.getObjectByName("Wolf3D_Head") as Mesh | SkinnedMesh;

	if (
		faceMesh &&
		faceMesh.morphTargetDictionary &&
		faceMesh.morphTargetInfluences
	) {
		const dict = faceMesh.morphTargetDictionary;
		const influences = faceMesh.morphTargetInfluences;

		const folder = gui.addFolder("Morph Targets").close();

		// Create one slider per morph target
		for (const [morphName, index] of Object.entries(dict)) {
			folder.add(influences, index, 0, 1, 0.01).name(morphName);
		}
	} else {
		console.warn("No morph targets found on Face mesh.");
	}
}
/**
 * Sanitizes an animation clip by removing invalid tracks that reference non-existent nodes.
 *
 * @param clip - The AnimationClip to sanitize
 * @param root - The root Object3D containing the animation hierarchy
 * @returns A new AnimationClip with only valid tracks that reference existing nodes
 *
 * @remarks
 * This export function filters out animation tracks where the target node name doesn't exist in the
 * provided Object3D hierarchy. This is useful when applying animations from one model to another
 * where node names might not match exactly.
 *
 * @example
 * ```ts
 * const validClip = sanitizeClip(originalClip, modelRoot);
 * mixer.clipAction(validClip).play();
 * ```
 */
export function sanitizeClip(clip: AnimationClip, root: Object3D) {
	const validTracks = clip.tracks.filter((track) => {
		const [nodeName] = track.name.split(".");
		return root.getObjectByName(nodeName) !== undefined;
	});
	return new AnimationClip(clip.name, clip.duration, validTracks);
}

/**
 * Creates a hierarchical string representation of an object tree structure.
 *
 * @param obj - The root node to start dumping from
 * @param lines - Array to store the output lines (used internally for recursion)
 * @param isLast - Whether this node is the last child of its parent
 * @param prefix - The current line prefix for proper tree visualization
 * @returns Array of strings representing the tree structure
 *
 * @remarks
 * This export function creates a tree-like ASCII representation of an object hierarchy,
 * useful for debugging and visualizing nested object structures. Each line shows
 * the object's name (or "*no-name*" if unnamed) and its type.
 *
 * The tree uses the following symbols:
 * - └─ for the last child of a parent
 * - ├─ for non-last children
 * - │  for vertical lines in the tree structure
 *
 * @example
 * ```ts
 * const node = {
 *   name: "root",
 *   type: "Group",
 *   children: [{
 *     name: "child",
 *     type: "Mesh",
 *     children: []
 *   }]
 * };
 * const result = _dumpObject(node);
 * // Results in:
 * // root [Group]
 * // └─child [Mesh]
 * ```
 */

export function _dumpObject(
	obj: DumpNode,
	lines: string[] = [],
	isLast: boolean = true,
	prefix: string = "",
): string[] {
	const localPrefix = isLast ? "└─" : "├─";

	lines.push(
		`${prefix}${prefix ? localPrefix : ""}${obj.name ?? "*no-name*"} [${obj.type}]`,
	);

	const newPrefix = prefix + (isLast ? "  " : "│ ");
	const lastNdx = obj.children.length - 1;

	obj.children.forEach((child, ndx) => {
		const childIsLast = ndx === lastNdx;
		_dumpObject(child, lines, childIsLast, newPrefix);
	});

	return lines;
}

export type MorphGetter = ReturnType<typeof getMorphs>;
export function getMorphs(
	root: Object3D,
	targetNames: string[],
	node: string = "Wolf3D_Head",
): {
	mesh: SkinnedMesh;
	indices: Record<string, number>;
	set: (values: Record<string, number>) => void;
} | null {
	const faceMesh = root.getObjectByName(node) as SkinnedMesh;
	if (!faceMesh?.morphTargetDictionary) return null;

	const indices: Record<string, number> = {};
	for (const name of targetNames) {
		const idx = faceMesh.morphTargetDictionary[name];
		if (idx !== undefined) {
			indices[name] = idx;
		}
	}

	// A helper to directly set influences
	const set = (values: Record<string, number>) => {
		if (!faceMesh.morphTargetInfluences) return;
		for (const [name, value] of Object.entries(values)) {
			const idx = indices[name];
			if (idx !== undefined) {
				faceMesh.morphTargetInfluences[idx] = value;
			}
		}
	};
	return { mesh: faceMesh, indices, set };
}

export function lerpMorphTarget(
	mesh: SkinnedMesh,
	target: string,
	value: number,
	speed = 0.1,
) {
	if (!mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;

	const index = mesh.morphTargetDictionary[target];
	if (index === undefined) return;

	const current = mesh.morphTargetInfluences[index] ?? 0;
	mesh.morphTargetInfluences[index] = MathUtils.lerp(current, value, speed);
}

interface DumpNode {
	name?: string;
	type: string;
	children: DumpNode[];
}
