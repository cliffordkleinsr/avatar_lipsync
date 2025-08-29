import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
	createEffect,
	createSignal,
	onCleanup,
	type Component,
} from "solid-js";
import { useScene } from "./ThreeCanvas/Canvas";
import {
	AnimationMixer,
	type Object3D,
	Clock,
	type AnimationAction,
	MathUtils,
} from "three";
import GUI from "lil-gui";
import {
	getMorphs,
	lerpMorphTarget,
	morphTargets,
	sanitizeClip,
	setupFacialGui,
} from "./utils";
const Avatar: Component = () => {
	let mixer: AnimationMixer | undefined;
	let root: Object3D | undefined;

	// Store all actions by name
	const actions: Record<string, AnimationAction> = {};
	const [current, setCurrent] = createSignal<string>("idle");
	const [blink, setBlink] = createSignal(false);
	createEffect(() => {
		const {
			instance: { scene },
		} = useScene();
		const loader = new GLTFLoader();

		loader.load("/68b01009ef0bae88b0caf7ac.glb", (gltf: GLTF) => {
			root = gltf.scene;
			root.position.set(0.04, -0.47, 1.49);
			scene?.add(root);

			mixer = new AnimationMixer(root);

			// load idle
			loader.load("/idle.glb", (idleGltf: GLTF) => {
				if (!mixer) return;
				const idleClip = idleGltf.animations[0];
				if (!root) return;
				const clip = sanitizeClip(idleClip, root);
				actions.idle = mixer.clipAction(clip);
				actions.idle.play(); // start idle by default
			});

			// load speech
			loader.load("/speech.glb", (talkingGltf: GLTF) => {
				if (!mixer) return;
				const talkingClip = talkingGltf.animations[0];
				if (!root) return;
				const clip = sanitizeClip(talkingClip, root);
				actions.speech = mixer.clipAction(clip);
			});

			// lil-gui setup
			const gui = new GUI();
			const params = { action: "idle" };

			gui.add(params, "action", ["idle", "speech"]).onChange((name: string) => {
				if (!mixer) return;

				// fade out current, fade in new
				const prev = actions[current()];
				const next = actions[name];

				if (prev && prev !== next) {
					prev.fadeOut(0.5);
				}
				if (next) {
					next.reset().fadeIn(0.5).play();
					setCurrent(name);
				}
			});

			setupFacialGui(root, gui);
			const posFolder = gui.addFolder("Avatar Position").close();
			posFolder.add(root.position, "x", -5, 5, 0.01).name("X");
			posFolder.add(root.position, "y", -5, 5, 0.01).name("Y");
			posFolder.add(root.position, "z", -5, 5, 0.01).name("Z");

			const obj = {
				fullBody: () => {
					if (root) {
						root.position.set(0, 0, 0); // adjust to your scene
						root.scale.set(1, 1, 1);
					}
				},
				closeup: () => {
					if (root) {
						root.position.set(0.04, -0.47, 1.49); // bring closer to camera
					}
				},
			};

			gui.add(obj, "fullBody").name("Full Body View");
			gui.add(obj, "closeup").name("Closeup View");
			morphTargets(root, gui);

			// blink morphs

			const blinkTargets = getMorphs(root, ["eyeBlinkLeft", "eyeBlinkRight"]);

			function updateBlink(open: boolean) {
				if (!blinkTargets) return;
				const targetValue = open ? 0 : 1; // 0 = eyes open, 1 = eyes closed
				for (const idx of Object.values(blinkTargets.indices)) {
					lerpMorphTarget(blinkTargets.mesh, idx, targetValue, 0.2);
				}
			}
			// update loop
			const clock = new Clock();
			const update = () => {
				const delta = clock.getDelta();
				mixer?.update(delta);

				// blinking
				updateBlink(blink());
				requestAnimationFrame(update);
			};

			update();
		});

		onCleanup(() => {
			if (root) scene?.remove(root);
		});
	});
	createEffect(() => {
		let blinkTimeout: ReturnType<typeof setTimeout> = setTimeout(() => {});
		function nextBlink() {
			blinkTimeout = setTimeout(
				() => {
					setBlink(true);
					setTimeout(() => {
						setBlink(false);
						nextBlink();
					}, 2000);
				},
				MathUtils.randInt(200, 500),
			);
		}
		nextBlink();

		onCleanup(() => clearTimeout(blinkTimeout));
	});

	return null;
};

export default Avatar;
