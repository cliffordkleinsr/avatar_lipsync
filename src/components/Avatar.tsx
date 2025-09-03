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
	type MorphGetter,
	morphTargets,
	sanitizeClip,
	setupFacialGui,
} from "./utils";
import styles from "./modules/experience.module.css";
import { Lipsync, VISEMES } from "wawa-lipsync";
import { chatAction } from "~/api";
import { useSubmission } from "@solidjs/router";

let headMorphs: MorphGetter;
let teethMorphs: MorphGetter;
let blinkTargets: MorphGetter;
const Avatar: Component = () => {
	let mixer: AnimationMixer | undefined;
	let root: Object3D | undefined;

	const [_play, setPlay] = createSignal(false);
	let gui: typeof GUI.prototype | undefined;
	let audio: typeof Audio.prototype | undefined;

	// Store all actions by name
	const actions: Record<string, AnimationAction> = {};
	const [current, setCurrent] = createSignal<string>("idle");
	const [blink, setBlink] = createSignal(false);

	createEffect(() => {
		// gui setup
		gui = new GUI();

		if (window.innerWidth < 450) {
			gui.close();
		}
		const params = { action: "idle" };

		const aud_params = { playAudio: false };

		gui.add(aud_params, "playAudio").onChange((value: boolean) => {
			setPlay(value);

			if (value) {
				audio.play();

				// 🔹 switch to speech animation when audio starts
				const prev = actions[current()];
				const next = actions.speech;

				if (prev && prev !== next) prev.fadeOut(0.5);
				if (next) {
					next.reset().fadeIn(0.5).play();
					setCurrent("speech");
				}

				// optional: when audio ends → go back to idle
				audio.onended = () => {
					const speech = actions.speech;
					const idle = actions.idle;
					if (speech) speech.fadeOut(0.5);
					if (idle) {
						idle.reset().fadeIn(0.5).play();
						setCurrent("idle");
					}
					setPlay(false);
				};
			} else {
				audio.pause();
				audio.currentTime = 0;

				// 🔹 back to idle when stopped manually
				const prev = actions[current()];
				const next = actions.idle;

				if (prev && prev !== next) prev.fadeOut(0.5);
				if (next) {
					next.reset().fadeIn(0.5).play();
					setCurrent("idle");
				}
			}
		});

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
	});
	createEffect(() => {
		audio = new Audio("/src/components/audio/brave_warrior.mp3");

		const {
			instance: { scene },
		} = useScene();
		const loader = new GLTFLoader();

		loader.load("/68b01009ef0bae88b0caf7ac.glb", (gltf: GLTF) => {
			root = gltf.scene;
			root.position.set(0.0, -0.47, 1.1);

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

			const lipsyncManager = new Lipsync();

			lipsyncManager.connectAudio(audio);

			// load speech
			loader.load("/speech.glb", (talkingGltf: GLTF) => {
				if (!mixer) return;
				const talkingClip = talkingGltf.animations[0];
				if (!root) return;
				const clip = sanitizeClip(talkingClip, root);
				actions.speech = mixer.clipAction(clip);
			});

			// lil-gui setup

			if (!gui) return;
			setupFacialGui(root, gui);
			const posFolder = gui.addFolder("Avatar Position");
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
						root.position.set(0.0, -0.47, 1.1); // bring closer to camera
					}
				},
			};
			const viewFol = gui.addFolder("Avatar View");
			viewFol.add(obj, "fullBody").name("Full Body View");
			viewFol.add(obj, "closeup").name("Closeup View");
			morphTargets(root, gui);

			// blink morphs

			blinkTargets = getMorphs(root, ["eyeBlinkLeft", "eyeBlinkRight"]);

			// cache once after model load
			headMorphs = getMorphs(root, Object.values(VISEMES), "Wolf3D_Head");
			teethMorphs = getMorphs(root, Object.values(VISEMES), "Wolf3D_Teeth");

			// update loop
			const clock = new Clock();
			const update = () => {
				const delta = clock.getDelta();
				mixer?.update(delta);
				// visemes
				lipsyncManager.processAudio();
				const viseme = lipsyncManager.viseme;
				updateViseme(viseme);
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

	let formRef: HTMLFormElement | undefined;
	let aud: typeof Audio.prototype | undefined;
	const submission = useSubmission(chatAction);
	createEffect(() => {
		if (submission.result) {
			formRef?.reset();
			aud = new Audio(submission.result);
			let rafId: number;
			const lipsyncManager = new Lipsync();
			lipsyncManager.connectAudio(aud);
			function update() {
				lipsyncManager.processAudio();
				const viseme = lipsyncManager.viseme;
				updateViseme(viseme);
				rafId = requestAnimationFrame(update);
			}

			update();
			aud.play();

			aud.onended = () => {
				// console.log("Ended");
				aud.pause();
				aud.currentTime = 0;
			};

			onCleanup(() => {
				if (aud) {
					aud.pause();
					aud.src = ""; // release media element resource
					aud.load(); // fully reset
					aud = undefined;
				}
				if (rafId) {
					cancelAnimationFrame(rafId);
				}
			});
		}
	});

	return (
		<form
			method="post"
			action={chatAction}
			class={styles.container}
			ref={formRef}
		>
			<div>
				<input name="message" type="text" placeholder="Type a message..." />
				<button type="submit">Send</button>
			</div>
		</form>
	);
};

export default Avatar;

function updateViseme(activeViseme: string) {
	if (!headMorphs || !teethMorphs) return;

	for (const name of Object.values(VISEMES)) {
		const targetValue = name === activeViseme ? 1 : 0;

		lerpMorphTarget(headMorphs.mesh, name, targetValue, 0.2);
		lerpMorphTarget(teethMorphs.mesh, name, targetValue, 0.2);
	}
}

function updateBlink(open: boolean) {
	if (!blinkTargets) return;
	const targetValue = open ? 0 : 1; // 0 = eyes open, 1 = eyes closed
	for (const name of Object.keys(blinkTargets.indices)) {
		lerpMorphTarget(blinkTargets.mesh, name, targetValue, 0.2);
	}
}
