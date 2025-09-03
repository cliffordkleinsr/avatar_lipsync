import {
	WebGLRenderer,
	Scene,
	PerspectiveCamera,
	DirectionalLight,
} from "three";

function threeCanvas(canvas: HTMLCanvasElement) {
	// renderer
	const renderer = new WebGLRenderer({
		canvas,
		antialias: true,
		// alpha: true,
		// premultipliedAlpha: false,
	});
	renderer.autoClearColor = false;
	// camera
	const fov = 75;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const aspect = w / h; // the canvas default
	const near = 0.1;
	const far = 5;

	const camera = new PerspectiveCamera(fov, aspect, near, far);
	// camera.position.z = 2;
	camera.position.set(0, 1, 2);
	renderer.setSize(w, h);
	// scene
	const scene = new Scene();

	// // light
	const light = new DirectionalLight(0xffffff, 3);
	light.position.set(-1, 2, 4);
	scene.add(light);

	// responsive design
	function resizeRendererToDisplaySize(renderer: WebGLRenderer) {
		const canvas = renderer.domElement;
		const pixelRatio = window.devicePixelRatio;
		const width = Math.floor(canvas.clientWidth * pixelRatio);
		const height = Math.floor(canvas.clientHeight * pixelRatio);
		const needResize = canvas.width !== width || canvas.height !== height;
		if (needResize) {
			renderer.setSize(width, height, false);
		}
		return needResize;
	}
	// animations
	function render(time: number) {
		time *= 0.0001; // convert time to seconds

		// handle resize
		if (resizeRendererToDisplaySize(renderer)) {
			const canvas = renderer.domElement;
			camera.aspect = canvas.clientWidth / canvas.clientHeight;
			camera.updateProjectionMatrix();
		}

		// cube.rotation.x = time;
		// cube.rotation.y = time;

		renderer.render(scene, camera);

		requestAnimationFrame(render);
	}

	requestAnimationFrame(render);

	return {
		scene,
		camera,
		renderer,
	};
}

export default threeCanvas;
