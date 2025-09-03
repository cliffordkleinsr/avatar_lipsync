import {
	type ParentComponent,
	createContext,
	useContext,
	onMount,
} from "solid-js";
import threeCanvas from "./initThree";
import styles from "../modules/canvas.module.css";
import type { PerspectiveCamera, Scene, WebGLRenderer } from "three";
import {
	createStore,
	produce,
	type SetStoreFunction,
	type Store,
} from "solid-js/store";
// Create a context for the scene

type Instance = {
	scene: Store<Scene | undefined>;
	camera: Store<PerspectiveCamera | undefined>;
	renderer: Store<WebGLRenderer | undefined>;
};
type SceneContextType = {
	instance: Instance;
	setInstance: SetStoreFunction<Instance>;
};

const SceneContext = createContext<SceneContextType>();

export const useScene = () => {
	const ctx = useContext(SceneContext);
	if (!ctx) throw new Error("useScene must be used within a <Canvas />");
	return ctx;
};

const Canvas: ParentComponent = (props) => {
	let canvasRef: HTMLCanvasElement | undefined;

	const [instance, setInstance] = createStore<Instance>({
		scene: undefined,
		camera: undefined,
		renderer: undefined,
	});
	// const [scene, setScene] = createSignal<Scene | undefined>(undefined);
	// const [camera, setCamera] = createSignal<PerspectiveCamera | undefined>(undefined);
	onMount(() => {
		if (!canvasRef) return;
		const { scene, camera, renderer } = threeCanvas(canvasRef);
		setInstance(
			produce((v) => {
				v.camera = camera;
				v.scene = scene;
				v.renderer = renderer;
			}),
		);
		// setScene(scene);
		// setCamera(camera);
	});
	return (
		<SceneContext.Provider value={{ instance, setInstance }}>
			<canvas ref={canvasRef} class={styles.wrapper}></canvas>
			{props.children}
		</SceneContext.Provider>
	);
};

export default Canvas;
