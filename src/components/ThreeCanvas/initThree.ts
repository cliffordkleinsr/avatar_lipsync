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

	// geometry
	// const geometry = new BoxGeometry(1, 1, 1);
	// //     const material =  new MeshBasicMaterial({
	// //       color: 'red',
	// //   });
	// const material = new MeshPhongMaterial({
	// 	color: 0x44aa88,
	// });
	// const cube = new Mesh(geometry, material);

	// scene.add(cube);

	//
	function resizeRendererToDisplaySize(renderer: WebGLRenderer) {
		const canvas = renderer.domElement;
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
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
		resizeRendererToDisplaySize(renderer);

		// cube.rotation.x = time;
		// cube.rotation.y = time;

		renderer.render(scene, camera);

		requestAnimationFrame(render);
	}

	requestAnimationFrame(render);

	return {
		scene,
		camera,
	};
}

export default threeCanvas;
