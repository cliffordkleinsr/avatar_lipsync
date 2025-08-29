import { Title } from "@solidjs/meta";
import Avatar from "~/components/Avatar";
import Canvas from "~/components/ThreeCanvas/Canvas";

export default function Home() {
	return (
		<main>
			<Title>Hello World</Title>
			<Canvas>
				<Avatar />
			</Canvas>
		</main>
	);
}
